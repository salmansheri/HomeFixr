package com.homefixr.backend.payments;

import com.homefixr.backend.bookings.Actor;
import com.homefixr.backend.bookings.BookingBilling;
import com.homefixr.backend.bookings.BookingService;
import com.homefixr.backend.bookings.BookingStatus;
import com.homefixr.backend.catalog.PriceUnit;
import com.homefixr.backend.common.error.ApiException;
import com.homefixr.backend.common.error.ErrorCode;
import com.homefixr.backend.common.error.NotFoundException;
import com.homefixr.backend.common.web.PageResponse;
import com.homefixr.backend.payments.internal.LedgerEntry;
import com.homefixr.backend.payments.internal.LedgerRepository;
import com.homefixr.backend.payments.internal.Payment;
import com.homefixr.backend.payments.internal.PaymentGateway;
import com.homefixr.backend.payments.internal.PaymentRepository;
import com.homefixr.backend.payments.internal.PlatformSettings;
import com.homefixr.backend.payments.internal.PlatformSettingsRepository;
import com.homefixr.backend.payments.internal.Refund;
import com.homefixr.backend.payments.internal.RefundRepository;
import com.homefixr.backend.users.Role;
import com.homefixr.backend.users.UserAccount;
import com.homefixr.backend.users.UserService;
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.net.URLEncoder;
import java.nio.charset.StandardCharsets;
import java.sql.Timestamp;
import java.time.Duration;
import java.time.Instant;
import java.time.OffsetDateTime;
import java.util.EnumSet;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.UUID;
import java.util.function.Supplier;
import java.util.stream.Collectors;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.client.RestClientException;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.json.JsonMapper;

/**
 * Payments for completed bookings, the worker earnings ledger, refunds and commission.
 *
 * <p>The customer pays after the job is COMPLETED: online through a Razorpay payment link, which
 * is confirmed by the signed browser callback or the signed webhook (whichever arrives first), or
 * in cash, which the worker confirms. Commission is taken at the rate in force when the payment
 * is made. Every change locks the payment row first.
 */
@Service
public class PaymentService {

    public static final String CALLBACK_PATH = "/api/v1/payments/razorpay/callback";

    /** What the stand-in checkout page shows, and the signed callback it links to. */
    public record StubCheckout(BigDecimal amount, String serviceName, String paidCallbackQuery) {}

    /** How a browser callback ended, for the page the customer sees. */
    public enum CallbackOutcome { PAID, NOT_PAID, INVALID }

    private static final Logger log = LoggerFactory.getLogger(PaymentService.class);
    private static final BigDecimal HUNDRED = BigDecimal.valueOf(100);
    private static final int LEDGER_PAGE = 100;

    private final PaymentRepository payments;
    private final RefundRepository refunds;
    private final LedgerRepository ledger;
    private final PlatformSettingsRepository settings;
    private final PaymentGateway gateway;
    private final BookingService bookings;
    private final UserService users;
    private final ApplicationEventPublisher events;
    private final JsonMapper json = JsonMapper.builder().build();

    PaymentService(PaymentRepository payments, RefundRepository refunds, LedgerRepository ledger,
                   PlatformSettingsRepository settings, PaymentGateway gateway, BookingService bookings,
                   UserService users, ApplicationEventPublisher events) {
        this.payments = payments;
        this.refunds = refunds;
        this.ledger = ledger;
        this.settings = settings;
        this.gateway = gateway;
        this.bookings = bookings;
        this.users = users;
        this.events = events;
    }

    // --- Customers and workers ---

    /** The payment (or receipt) of a completed booking, for its customer or worker. */
    @Transactional(readOnly = true)
    public PaymentView get(UUID userId, UUID bookingId) {
        BookingBilling b = bookings.billing(bookingId);
        Actor viewer = viewer(userId, b);
        requireCompleted(b);
        return toView(payments.findByBookingId(bookingId).orElse(null), b, viewer);
    }

    /**
     * A Razorpay payment link for the booking (the same one on every call until it's paid).
     * {@code baseUrl} is this backend's address as the phone reached it, for the return page.
     */
    @Transactional
    public PaymentLinkResponse link(UUID customerId, UUID bookingId, String baseUrl) {
        BookingBilling b = bookings.billing(bookingId);
        if (viewer(customerId, b) != Actor.CUSTOMER) {
            throw notFound();
        }
        requireCompleted(b);
        Payment p = payments.lockByBookingId(bookingId).orElse(null);
        if (p != null && p.isPaid()) {
            throw new ApiException(ErrorCode.INVALID_STATE, "This booking is already paid.");
        }
        if (p == null) {
            // shortcut: two first taps at once make the second hit the unique booking_id (500); retry works.
            p = payments.save(new Payment(bookingId, b.customerId(), b.workerId(), chargeable(b), PaymentMethod.ONLINE));
        }
        if (p.getGatewayLinkId() == null) {
            Payment payment = p;
            PaymentGateway.Link link = callGateway(() -> gateway.createLink(payment.getId().toString(),
                    paise(payment.getAmount()), "HomeFixr: " + b.serviceName(), baseUrl + CALLBACK_PATH));
            p.attachLink(link.id(), link.url());
        }
        return new PaymentLinkResponse(p.getGatewayLinkUrl(), gateway.isStub());
    }

    /** The assigned worker confirms the customer paid in cash. Repeating it is a no-op. */
    @Transactional
    public PaymentView confirmCash(UUID workerId, UUID bookingId) {
        BookingBilling b = bookings.billing(bookingId);
        if (viewer(workerId, b) != Actor.WORKER) {
            throw notFound();
        }
        requireCompleted(b);
        Payment p = payments.lockByBookingId(bookingId).orElse(null);
        if (p != null && p.isPaid()) {
            if (p.getMethod() == PaymentMethod.CASH) {
                return toView(p, b, Actor.WORKER);
            }
            throw new ApiException(ErrorCode.INVALID_STATE, "The customer already paid online for this job.");
        }
        if (p == null) {
            p = payments.save(new Payment(bookingId, b.customerId(), b.workerId(), chargeable(b), PaymentMethod.CASH));
        }
        pay(p, b, PaymentMethod.CASH, null, Actor.WORKER);
        return toView(p, b, Actor.WORKER);
    }

    @Transactional(readOnly = true)
    public EarningsView earnings(UUID workerId) {
        return earningsOf(workerId);
    }

    // --- Razorpay ---

    /** The browser's return from a payment link, signed with the key secret. */
    @Transactional
    public CallbackOutcome onCallback(String paymentId, String linkId, String referenceId, String status,
                                      String signature) {
        String payload = String.join("|", nullToEmpty(linkId), nullToEmpty(referenceId), nullToEmpty(status),
                nullToEmpty(paymentId));
        if (!"paid".equals(status)) {
            return CallbackOutcome.NOT_PAID; // changes nothing, so no signature needed
        }
        if (linkId == null || paymentId == null
                || !PaymentGateway.signatureMatches(gateway.keySecret(), payload, signature)) {
            log.warn("Rejected a payment callback with a bad signature (link {})", linkId);
            return CallbackOutcome.INVALID;
        }
        paidOnline(linkId, paymentId);
        return CallbackOutcome.PAID;
    }

    /** Razorpay webhook. Only {@code payment_link.paid} matters; anything else is acknowledged and ignored. */
    @Transactional
    public void onWebhook(String body, String signature) {
        if (!PaymentGateway.signatureMatches(gateway.webhookSecret(), body, signature)) {
            throw new ApiException(ErrorCode.BAD_REQUEST, "Invalid webhook signature.");
        }
        JsonNode event = json.readTree(body);
        if (!"payment_link.paid".equals(event.path("event").asString(""))) {
            return;
        }
        String linkId = event.path("payload").path("payment_link").path("entity").path("id").asString(null);
        String paymentId = event.path("payload").path("payment").path("entity").path("id").asString(null);
        if (linkId != null && paymentId != null) {
            paidOnline(linkId, paymentId);
        }
    }

    /** For the stand-in's test page; 404 when Razorpay is configured. */
    @Transactional(readOnly = true)
    public StubCheckout stubCheckout(String linkId) {
        Payment p = gateway.isStub() ? payments.findByGatewayLinkId(linkId).orElse(null) : null;
        if (p == null) {
            throw new NotFoundException("Payment link not found.");
        }
        String paymentId = "pay_stub_" + UUID.randomUUID().toString().replace("-", "").substring(0, 14);
        String reference = p.getId().toString();
        String signature = PaymentGateway.hmacSha256Hex(gateway.keySecret(),
                String.join("|", linkId, reference, "paid", paymentId));
        String query = "razorpay_payment_id=%s&razorpay_payment_link_id=%s&razorpay_payment_link_reference_id=%s"
                .formatted(paymentId, linkId, reference)
                + "&razorpay_payment_link_status=paid&razorpay_signature=" + URLEncoder.encode(signature, StandardCharsets.UTF_8);
        return new StubCheckout(p.getAmount(), bookings.billing(p.getBookingId()).serviceName(), query);
    }

    private void paidOnline(String linkId, String gatewayPaymentId) {
        Payment p = payments.lockByLinkId(linkId).orElse(null);
        if (p == null) {
            log.warn("Payment for unknown link {} ({})", linkId, gatewayPaymentId);
            return;
        }
        if (p.isPaid()) {
            if (!gatewayPaymentId.equals(p.getGatewayPaymentId())) {
                // Paid twice, e.g. the worker confirmed cash and the customer then paid the link: give it back.
                String refundId = callGateway(() -> gateway.refund(gatewayPaymentId, paise(p.getAmount())));
                log.warn("Booking {} was already paid; refunded duplicate payment {} as {}", p.getBookingId(),
                        gatewayPaymentId, refundId);
            }
            return; // the callback and the webhook both report the same payment
        }
        pay(p, bookings.billing(p.getBookingId()), PaymentMethod.ONLINE, gatewayPaymentId, Actor.CUSTOMER);
    }

    // --- Admins ---

    @Transactional(readOnly = true)
    public PageResponse<AdminPaymentSummary> adminList(Set<PaymentStatus> statuses, int page, int size) {
        Set<PaymentStatus> filter = statuses == null || statuses.isEmpty() ? EnumSet.allOf(PaymentStatus.class)
                : statuses;
        return PageResponse.of(payments.findByStatusInOrderByCreatedAtDesc(filter, PageRequest.of(page, size)), p ->
                new AdminPaymentSummary(p.getId(), receiptNumber(p), p.getBookingId(),
                        bookings.billing(p.getBookingId()).serviceName(), users.get(p.getCustomerId()).fullName(),
                        users.get(p.getWorkerId()).fullName(), p.getAmount(), p.getMethod(), p.getStatus(),
                        p.getCommissionAmount(), p.getRefundedAmount(), p.getPaidAt(), p.getCreatedAt()));
    }

    @Transactional(readOnly = true)
    public AdminPaymentView adminGet(UUID paymentId) {
        return toAdminView(payments.findById(paymentId).orElseThrow(PaymentService::notFound));
    }

    /**
     * Refunds part or all of a payment. Online payments go back through Razorpay; cash refunds are
     * recorded here and paid back outside the app. The worker's ledger loses their share of it.
     */
    @Transactional
    public AdminPaymentView refund(UUID adminId, UUID paymentId, BigDecimal amount, String reason) {
        Payment p = payments.lockById(paymentId).orElseThrow(PaymentService::notFound);
        if (!p.isPaid()) {
            throw new ApiException(ErrorCode.INVALID_STATE, "Nothing has been paid for this booking yet.");
        }
        BigDecimal refund = amount.setScale(2, RoundingMode.HALF_UP);
        if (refund.signum() <= 0 || refund.compareTo(p.refundable()) > 0) {
            throw new ApiException(ErrorCode.VALIDATION_FAILED, "You can refund up to ₹%s.".formatted(p.refundable()));
        }
        // shortcut: if the commit fails after Razorpay accepts, the refund isn't recorded here; reconcile from the Razorpay dashboard.
        String refundId = p.getMethod() == PaymentMethod.ONLINE
                ? callGateway(() -> gateway.refund(p.getGatewayPaymentId(), paise(refund))) : null;
        refunds.save(new Refund(p.getId(), refund, reason.strip(), refundId, adminId));
        p.addRefund(refund);
        BookingBilling b = bookings.billing(p.getBookingId());
        addLedger(p.getWorkerId(), LedgerType.REFUND, refund.subtract(commissionOn(refund, p.getCommissionPercent())).negate(),
                p.getId(), null, "Refund on " + b.serviceName() + ": " + reason.strip(), adminId);
        events.publishEvent(b.paymentMessage(Actor.ADMIN));
        return toAdminView(p);
    }

    @Transactional(readOnly = true)
    public PaymentsOverviewView overview() {
        Object[] t = payments.totals().getFirst();
        Object[] o = ledger.outstanding().getFirst();
        return new PaymentsOverviewView(((Number) t[4]).longValue(), money(t[0]), money(t[1]), money(t[2]),
                money(t[3]), money(o[0]), money(o[1]), platform().getCommissionPercent());
    }

    @Transactional(readOnly = true)
    public CommissionView commission() {
        return toCommissionView(platform());
    }

    /** Applies to payments made from now on; paid ones keep their rate. */
    @Transactional
    public CommissionView setCommission(UUID adminId, BigDecimal percent) {
        PlatformSettings s = platform();
        s.setCommission(percent.setScale(2, RoundingMode.HALF_UP), adminId);
        return toCommissionView(s);
    }

    @Transactional(readOnly = true)
    public PageResponse<WorkerBalanceSummary> balances(int page, int size) {
        return PageResponse.of(ledger.balances(PageRequest.of(page, size)), row -> {
            UserAccount worker = users.get((UUID) row[0]);
            return new WorkerBalanceSummary(worker.id(), worker.fullName(), worker.phone(), money(row[1]),
                    instant(row[2]));
        });
    }

    @Transactional(readOnly = true)
    public EarningsView adminLedger(UUID workerId) {
        users.get(workerId);
        return earningsOf(workerId);
    }

    /**
     * Records money that moved outside the app: a PAYOUT to the worker, or a SETTLEMENT the worker
     * paid HomeFixr (commission on cash jobs).
     */
    @Transactional
    public EarningsView recordPayout(UUID adminId, UUID workerId, LedgerType type, BigDecimal amount,
                                     String reference, String note) {
        if (type != LedgerType.PAYOUT && type != LedgerType.SETTLEMENT) {
            throw new ApiException(ErrorCode.VALIDATION_FAILED, "Record a PAYOUT or a SETTLEMENT.");
        }
        if (!users.get(workerId).has(Role.WORKER)) {
            throw new NotFoundException("Worker not found.");
        }
        BigDecimal value = amount.setScale(2, RoundingMode.HALF_UP);
        addLedger(workerId, type, type == LedgerType.PAYOUT ? value.negate() : value, null, blankToNull(reference),
                blankToNull(note), adminId);
        return earningsOf(workerId);
    }

    // --- Shared ---

    private void pay(Payment p, BookingBilling b, PaymentMethod method, String gatewayPaymentId, Actor actor) {
        BigDecimal percent = platform().getCommissionPercent();
        BigDecimal commission = commissionOn(p.getAmount(), percent);
        p.markPaid(method, gatewayPaymentId, percent, commission);
        if (method == PaymentMethod.ONLINE) {
            addLedger(p.getWorkerId(), LedgerType.EARNING, p.getAmount().subtract(commission), p.getId(), null,
                    "Online payment for " + b.serviceName(), null);
        } else {
            addLedger(p.getWorkerId(), LedgerType.COMMISSION, commission.negate(), p.getId(), null,
                    "Commission on cash payment for " + b.serviceName(), null);
        }
        events.publishEvent(b.paymentMessage(actor));
    }

    private void addLedger(UUID workerId, LedgerType type, BigDecimal amount, UUID paymentId, String reference,
                           String note, UUID createdBy) {
        if (amount.signum() != 0) {
            ledger.save(new LedgerEntry(workerId, type, amount, paymentId, reference,
                    note == null || note.length() <= 300 ? note : note.substring(0, 300), createdBy));
        }
    }

    private EarningsView earningsOf(UUID workerId) {
        List<LedgerEntry> entries = ledger.findByWorkerIdOrderByIdDesc(workerId, PageRequest.of(0, LEDGER_PAGE));
        Set<UUID> paymentIds = entries.stream().map(LedgerEntry::getPaymentId).filter(id -> id != null)
                .collect(Collectors.toSet());
        Map<UUID, UUID> bookingOf = payments.findAllById(paymentIds).stream()
                .collect(Collectors.toMap(Payment::getId, Payment::getBookingId));
        List<LedgerEntryView> views = entries.stream().map(e -> new LedgerEntryView(e.getId(), e.getType(),
                e.getAmount(), e.getPaymentId() == null ? null : bookingOf.get(e.getPaymentId()), e.getReference(),
                e.getNote(), e.getCreatedAt())).toList();
        return new EarningsView(workerId, ledger.balance(workerId), views);
    }

    private PaymentView toView(Payment p, BookingBilling b, Actor viewer) {
        Integer hours = billedHours(b);
        boolean paid = p != null && p.isPaid();
        BigDecimal amount = p == null ? chargeable(b) : p.getAmount();
        BigDecimal commission = paid && viewer == Actor.WORKER ? p.getCommissionAmount() : null;
        BigDecimal earning = commission == null ? null : p.getAmount().subtract(commission)
                .subtract(p.getRefundedAmount().subtract(commissionOn(p.getRefundedAmount(), p.getCommissionPercent())));
        return new PaymentView(b.bookingId(), p == null ? PaymentStatus.DUE : p.getStatus(),
                p == null ? null : p.getMethod(), amount, b.serviceName(), b.basePrice(), b.priceUnit(), hours,
                b.addressLabel(), b.completedAt(), users.get(b.customerId()).fullName(),
                users.get(b.workerId()).fullName(), paid ? receiptNumber(p) : null, paid ? p.getPaidAt() : null,
                p == null ? BigDecimal.ZERO.setScale(2) : p.getRefundedAmount(), commission, earning);
    }

    private AdminPaymentView toAdminView(Payment p) {
        UserAccount customer = users.get(p.getCustomerId());
        UserAccount worker = users.get(p.getWorkerId());
        List<RefundView> refundViews = refunds.findByPaymentIdOrderByCreatedAtAsc(p.getId()).stream()
                .map(r -> new RefundView(r.getId(), r.getAmount(), r.getReason(), r.getGatewayRefundId(),
                        users.get(r.getCreatedBy()).fullName(), r.getCreatedAt()))
                .toList();
        return new AdminPaymentView(p.getId(), receiptNumber(p), p.getBookingId(),
                bookings.billing(p.getBookingId()).serviceName(), customer.id(), customer.fullName(), customer.phone(),
                worker.id(), worker.fullName(), worker.phone(), p.getAmount(), p.getMethod(), p.getStatus(),
                p.getCommissionPercent(), p.getCommissionAmount(), p.getRefundedAmount(), p.refundable(),
                p.getGatewayLinkId(), p.getGatewayPaymentId(), p.getPaidAt(), p.getCreatedAt(), refundViews);
    }

    private CommissionView toCommissionView(PlatformSettings s) {
        return new CommissionView(s.getCommissionPercent(), s.getUpdatedAt(),
                s.getUpdatedBy() == null ? null : users.get(s.getUpdatedBy()).fullName());
    }

    private PlatformSettings platform() {
        return settings.findById(PlatformSettings.ID)
                .orElseThrow(() -> new IllegalStateException("platform_settings row 1 is missing"));
    }

    /** Hours charged for per-hour services: start to completion, rounded up, at least 1. */
    static Integer billedHours(BookingBilling b) {
        if (b.priceUnit() != PriceUnit.HOUR) {
            return null;
        }
        if (b.startedAt() == null || b.completedAt() == null) {
            return 1;
        }
        long minutes = Duration.between(b.startedAt(), b.completedAt()).toMinutes();
        return (int) Math.max(1, (minutes + 59) / 60);
    }

    static BigDecimal amountDue(BookingBilling b) {
        Integer hours = billedHours(b);
        return b.basePrice().multiply(BigDecimal.valueOf(hours == null ? 1 : hours)).setScale(2, RoundingMode.HALF_UP);
    }

    private static BigDecimal chargeable(BookingBilling b) {
        BigDecimal amount = amountDue(b);
        if (amount.signum() <= 0) {
            throw new ApiException(ErrorCode.INVALID_STATE, "There's nothing to pay for this job.");
        }
        return amount;
    }

    static BigDecimal commissionOn(BigDecimal amount, BigDecimal percent) {
        return amount.multiply(percent).divide(HUNDRED, 2, RoundingMode.HALF_UP);
    }

    private static long paise(BigDecimal rupees) {
        return rupees.movePointRight(2).longValueExact();
    }

    private static String receiptNumber(Payment p) {
        return "HF-%06d".formatted(p.getReceiptNo());
    }

    private static <T> T callGateway(Supplier<T> call) {
        try {
            return call.get();
        } catch (RestClientException | IllegalStateException e) {
            log.warn("Razorpay call failed: {}", e.getMessage());
            throw new ApiException(ErrorCode.PAYMENT_GATEWAY_ERROR, "The payment service didn't respond. Try again.");
        }
    }

    private static Actor viewer(UUID userId, BookingBilling b) {
        if (userId.equals(b.customerId())) {
            return Actor.CUSTOMER;
        }
        if (userId.equals(b.workerId())) {
            return Actor.WORKER;
        }
        throw notFound();
    }

    private static void requireCompleted(BookingBilling b) {
        if (b.status() != BookingStatus.COMPLETED) {
            throw new ApiException(ErrorCode.INVALID_STATE, "Payment opens once the job is completed.");
        }
    }

    private static BigDecimal money(Object o) {
        return o == null ? BigDecimal.ZERO.setScale(2) : new BigDecimal(o.toString()).setScale(2, RoundingMode.HALF_UP);
    }

    private static Instant instant(Object o) {
        return switch (o) {
            case null -> null;
            case Instant i -> i;
            case OffsetDateTime odt -> odt.toInstant();
            case Timestamp ts -> ts.toInstant();
            default -> Instant.parse(o.toString());
        };
    }

    private static String blankToNull(String s) {
        return s == null || s.isBlank() ? null : s.strip();
    }

    private static String nullToEmpty(String s) {
        return s == null ? "" : s;
    }

    private static NotFoundException notFound() {
        return new NotFoundException("Payment not found.");
    }
}
