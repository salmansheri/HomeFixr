package com.homefixr.backend.payments.web;

import com.homefixr.backend.common.web.PageResponse;
import com.homefixr.backend.payments.AdminPaymentSummary;
import com.homefixr.backend.payments.AdminPaymentView;
import com.homefixr.backend.payments.CommissionView;
import com.homefixr.backend.payments.EarningsView;
import com.homefixr.backend.payments.LedgerType;
import com.homefixr.backend.payments.PaymentService;
import com.homefixr.backend.payments.PaymentStatus;
import com.homefixr.backend.payments.PaymentsOverviewView;
import com.homefixr.backend.payments.WorkerBalanceSummary;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.media.Schema;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import jakarta.validation.constraints.DecimalMax;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Digits;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.math.BigDecimal;
import java.util.Set;
import java.util.UUID;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

/** Secured by the {@code /api/v1/admin/**} rule (ADMIN only). */
@Tag(name = "Admin: payments")
@Validated
@RestController
@RequestMapping("/api/v1/admin")
public class AdminPaymentController {

    public record RefundRequest(
            @NotNull @DecimalMin(value = "0.01", message = "Enter an amount") @Digits(integer = 8, fraction = 2) BigDecimal amount,
            @NotBlank(message = "Give a reason") @Size(max = 300) String reason) {}

    public record CommissionRequest(
            @NotNull @DecimalMin(value = "0", message = "Commission can't be negative")
            @DecimalMax(value = "50", message = "Commission can be at most 50%") @Digits(integer = 2, fraction = 2) BigDecimal percent) {}

    public record PayoutRequest(
            @NotNull @Schema(allowableValues = {"PAYOUT", "SETTLEMENT"}, description = "PAYOUT: HomeFixr paid the worker. SETTLEMENT: the worker paid HomeFixr.") LedgerType type,
            @NotNull @DecimalMin(value = "0.01", message = "Enter an amount") @Digits(integer = 8, fraction = 2) BigDecimal amount,
            @Size(max = 100) String reference,
            @Size(max = 300) String note) {}

    private final PaymentService payments;

    AdminPaymentController(PaymentService payments) {
        this.payments = payments;
    }

    @Operation(summary = "Payments, newest first", description = "Filter with one or more status values; none means all.")
    @GetMapping("/payments")
    public PageResponse<AdminPaymentSummary> list(
            @RequestParam(required = false) Set<PaymentStatus> status,
            @RequestParam(defaultValue = "0") @Min(0) int page,
            @RequestParam(defaultValue = "20") @Min(1) @Max(50) int size) {
        return payments.adminList(status, page, size);
    }

    @Operation(summary = "Payment totals", description = "All-time money in, commission, refunds and worker balances, in INR.")
    @GetMapping("/payments/overview")
    public PaymentsOverviewView overview() {
        return payments.overview();
    }

    @Operation(summary = "A payment with its refunds")
    @GetMapping("/payments/{id}")
    public AdminPaymentView get(@PathVariable UUID id) {
        return payments.adminGet(id);
    }

    @Operation(summary = "Refund a payment",
            description = "Part or all of what's left. Online payments go back through Razorpay; cash refunds are only recorded. The worker's ledger loses their share.")
    @PostMapping("/payments/{id}/refunds")
    public AdminPaymentView refund(@AuthenticationPrincipal UUID adminId, @PathVariable UUID id,
                                   @Valid @RequestBody RefundRequest req) {
        return payments.refund(adminId, id, req.amount(), req.reason());
    }

    @Operation(summary = "Commission rate")
    @GetMapping("/settings/commission")
    public CommissionView commission() {
        return payments.commission();
    }

    @Operation(summary = "Change the commission rate", description = "0 to 50%. Applies to payments made from now on.")
    @PutMapping("/settings/commission")
    public CommissionView setCommission(@AuthenticationPrincipal UUID adminId, @Valid @RequestBody CommissionRequest req) {
        return payments.setCommission(adminId, req.percent());
    }

    @Operation(summary = "Worker balances", description = "Workers with ledger entries, largest balance first.")
    @GetMapping("/payouts")
    public PageResponse<WorkerBalanceSummary> balances(
            @RequestParam(defaultValue = "0") @Min(0) int page,
            @RequestParam(defaultValue = "20") @Min(1) @Max(50) int size) {
        return payments.balances(page, size);
    }

    @Operation(summary = "A worker's ledger")
    @GetMapping("/payouts/{workerId}")
    public EarningsView ledger(@PathVariable UUID workerId) {
        return payments.adminLedger(workerId);
    }

    @Operation(summary = "Record a payout or settlement", description = "Money that moved outside the app, e.g. a UPI transfer.")
    @PostMapping("/payouts/{workerId}")
    public EarningsView recordPayout(@AuthenticationPrincipal UUID adminId, @PathVariable UUID workerId,
                                     @Valid @RequestBody PayoutRequest req) {
        return payments.recordPayout(adminId, workerId, req.type(), req.amount(), req.reference(), req.note());
    }
}
