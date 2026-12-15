package com.homefixr.backend.bookings;

import com.homefixr.backend.bookings.internal.Booking;
import com.homefixr.backend.bookings.internal.BookingLog;
import com.homefixr.backend.bookings.internal.BookingLogRepository;
import com.homefixr.backend.bookings.internal.BookingMessaging.DispatchCommand;
import com.homefixr.backend.bookings.internal.BookingOffer;
import com.homefixr.backend.bookings.internal.BookingOfferRepository;
import com.homefixr.backend.bookings.internal.BookingRepository;
import com.homefixr.backend.bookings.internal.Dispatcher;
import com.homefixr.backend.bookings.internal.Review;
import com.homefixr.backend.bookings.internal.ReviewRepository;
import com.homefixr.backend.catalog.ServiceCatalog;
import com.homefixr.backend.catalog.ServiceSummary;
import com.homefixr.backend.common.error.ApiException;
import com.homefixr.backend.common.error.ErrorCode;
import com.homefixr.backend.common.error.NotFoundException;
import com.homefixr.backend.common.web.PageResponse;
import com.homefixr.backend.users.SavedAddress;
import com.homefixr.backend.users.UserAccount;
import com.homefixr.backend.users.UserService;
import com.homefixr.backend.workers.WorkerCandidate;
import com.homefixr.backend.workers.WorkerService;
import java.time.Duration;
import java.time.Instant;
import java.util.ArrayList;
import java.util.EnumSet;
import java.util.List;
import java.util.Set;
import java.util.UUID;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.redis.core.StringRedisTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.support.TransactionTemplate;

/**
 * Bookings for customers, workers and admins. Every status change locks the booking row first, so
 * concurrent accepts, cancels and dispatch rounds see each other's results.
 *
 * <p>Cancellation rules: customers can cancel until the job starts; the assigned worker can cancel
 * until the job starts, with a reason; admins can cancel anything not finished. Once IN_PROGRESS a
 * job can only be completed (or cancelled by an admin).
 */
@Service
public class BookingService {

    public record NewBooking(Long serviceId, UUID addressId, Instant scheduledFor, String note) {}

    static final Set<BookingStatus> ACTIVE = EnumSet.of(BookingStatus.REQUESTED, BookingStatus.ACCEPTED,
            BookingStatus.ON_THE_WAY, BookingStatus.IN_PROGRESS);
    static final Set<BookingStatus> JOBS = EnumSet.of(BookingStatus.ACCEPTED, BookingStatus.ON_THE_WAY,
            BookingStatus.IN_PROGRESS);
    static final Set<BookingStatus> FINISHED = EnumSet.of(BookingStatus.COMPLETED, BookingStatus.CANCELLED);
    private static final Set<BookingStatus> CUSTOMER_CAN_CANCEL = EnumSet.of(BookingStatus.REQUESTED,
            BookingStatus.ACCEPTED, BookingStatus.ON_THE_WAY);
    private static final Set<BookingStatus> WORKER_CAN_CANCEL = EnumSet.of(BookingStatus.ACCEPTED,
            BookingStatus.ON_THE_WAY);
    private static final Set<BookingStatus> REASSIGNABLE = EnumSet.of(BookingStatus.REQUESTED,
            BookingStatus.ACCEPTED, BookingStatus.ON_THE_WAY);
    /** Holds off a second accept while the first one is being written. The row lock is the real guarantee. */
    private static final Duration ACCEPT_GATE = Duration.ofSeconds(15);

    private final BookingRepository bookings;
    private final BookingOfferRepository offers;
    private final BookingLogRepository timeline;
    private final Dispatcher dispatcher;
    private final ServiceCatalog catalog;
    private final UserService users;
    private final WorkerService workers;
    private final BookingSlots slots;
    private final BookingProperties props;
    private final ApplicationEventPublisher events;
    private final StringRedisTemplate redis;
    private final TransactionTemplate tx;
    private final ReviewRepository reviews;

    BookingService(BookingRepository bookings, BookingOfferRepository offers, BookingLogRepository timeline,
                   Dispatcher dispatcher, ServiceCatalog catalog, UserService users, WorkerService workers,
                   BookingSlots slots, BookingProperties props, ApplicationEventPublisher events,
                   StringRedisTemplate redis, TransactionTemplate tx, ReviewRepository reviews) {
        this.bookings = bookings;
        this.offers = offers;
        this.timeline = timeline;
        this.dispatcher = dispatcher;
        this.catalog = catalog;
        this.users = users;
        this.workers = workers;
        this.slots = slots;
        this.props = props;
        this.events = events;
        this.redis = redis;
        this.tx = tx;
        this.reviews = reviews;
    }

    // --- Customers ---

    @Transactional
    public BookingView create(UUID customerId, NewBooking req) {
        ServiceSummary service = catalog.getActive(req.serviceId());
        SavedAddress address = users.getAddress(customerId, req.addressId());
        if (req.scheduledFor() != null && !slots.isAvailable(req.scheduledFor())) {
            throw new ApiException(ErrorCode.VALIDATION_FAILED, "That time slot isn't available. Pick another one.");
        }
        if (bookings.countByCustomerIdAndStatusIn(customerId, ACTIVE) >= props.maxActivePerCustomer()) {
            throw new ApiException(ErrorCode.CONFLICT, "You already have %d open bookings. Finish or cancel one first."
                    .formatted(props.maxActivePerCustomer()));
        }
        Booking booking = new Booking(customerId, service.id(), service.category().id(), service.name(),
                service.basePrice(), service.priceUnit(), address.fullLine(), address.label(), address.area(),
                address.latitude(), address.longitude(), req.scheduledFor(), blankToNull(req.note()));
        if (booking.isAsap() && dispatcher.freeCandidates(booking, Set.of()).isEmpty()) {
            throw new ApiException(ErrorCode.NO_WORKERS_NEARBY,
                    "No %s is available near this address right now. Try booking a time slot instead."
                            .formatted(service.category().name().toLowerCase()));
        }
        bookings.save(booking);
        timeline.save(new BookingLog(booking.getId(), BookingStatus.REQUESTED, Actor.CUSTOMER, customerId, null));
        changed(booking, Actor.CUSTOMER, List.of());
        events.publishEvent(DispatchCommand.round(booking.getId(), 1));
        return toView(booking, Actor.CUSTOMER);
    }

    /** The booking, if the caller is its customer or assigned worker; otherwise 404. */
    @Transactional(readOnly = true)
    public BookingView get(UUID userId, UUID bookingId) {
        Booking b = bookings.findById(bookingId).orElseThrow(BookingService::notFound);
        if (userId.equals(b.getCustomerId())) {
            return toView(b, Actor.CUSTOMER);
        }
        if (userId.equals(b.getWorkerId())) {
            return toView(b, Actor.WORKER);
        }
        throw notFound();
    }

    @Transactional(readOnly = true)
    public List<BookingSummary> customerBookings(UUID customerId, boolean active) {
        List<Booking> list = active
                ? bookings.findByCustomerIdAndStatusInOrderByCreatedAtDesc(customerId, ACTIVE)
                : bookings.findByCustomerIdAndStatusInOrderByCreatedAtDesc(customerId, FINISHED, PageRequest.of(0, 50))
                        .getContent();
        return list.stream().map(b -> toSummary(b, b.getWorkerId())).toList();
    }

    /** One review per completed booking, by its customer; adds the stars to the worker's rating. */
    @Transactional
    public BookingView review(UUID customerId, UUID bookingId, int stars, String comment) {
        Booking b = bookings.findForUpdate(bookingId).orElseThrow(BookingService::notFound);
        if (!customerId.equals(b.getCustomerId())) {
            throw notFound();
        }
        if (b.getStatus() != BookingStatus.COMPLETED) {
            throw new ApiException(ErrorCode.INVALID_STATE, "You can review a booking once the job is completed.");
        }
        if (reviews.existsById(bookingId)) {
            throw new ApiException(ErrorCode.CONFLICT, "You've already reviewed this booking.");
        }
        reviews.save(new Review(bookingId, b.getWorkerId(), customerId, stars, blankToNull(comment)));
        workers.recordRating(b.getWorkerId(), stars);
        return toView(b, Actor.CUSTOMER);
    }

    /** A worker's latest reviews, newest first, with the reviewer's name. */
    @Transactional(readOnly = true)
    public List<ReviewView> reviewsOf(UUID workerId, int limit) {
        return reviews.findByWorkerIdOrderByCreatedAtDesc(workerId, PageRequest.of(0, limit)).stream()
                .map(r -> toReviewView(r, users.get(r.getCustomerId()).fullName()))
                .toList();
    }

    /** For the payments module. */
    @Transactional(readOnly = true)
    public BookingBilling billing(UUID bookingId) {
        Booking b = bookings.findById(bookingId).orElseThrow(BookingService::notFound);
        return new BookingBilling(b.getId(), b.getCustomerId(), b.getWorkerId(), b.getStatus(), b.getServiceName(),
                b.getAddressLabel(), b.getBasePrice(), b.getPriceUnit(), b.getScheduledFor(), b.getStartedAt(),
                b.getCompletedAt());
    }

    // --- Workers ---

    @Transactional(readOnly = true)
    public List<BookingSummary> workerJobs(UUID workerId, boolean active) {
        List<Booking> list = active
                ? bookings.findByWorkerIdAndStatusInOrderByCreatedAtDesc(workerId, JOBS)
                : bookings.findByWorkerIdAndStatusInOrderByCreatedAtDesc(workerId, FINISHED, PageRequest.of(0, 50))
                        .getContent();
        return list.stream().map(b -> toSummary(b, b.getCustomerId())).toList();
    }

    @Transactional(readOnly = true)
    public List<OfferView> openOffers(UUID workerId) {
        List<OfferView> result = new ArrayList<>();
        for (BookingOffer o : offers.findByIdWorkerIdAndStatusAndExpiresAtAfterOrderByExpiresAtAsc(workerId,
                OfferStatus.OFFERED, Instant.now())) {
            bookings.findById(o.getBookingId())
                    .filter(b -> b.getStatus() == BookingStatus.REQUESTED)
                    .ifPresent(b -> result.add(new OfferView(b.getId(), b.getServiceName(), b.getBasePrice(),
                            b.getPriceUnit(), b.getAddressArea(), km(o.getDistanceMetres()), b.getScheduledFor(),
                            b.getNote(), o.getOfferedAt(), o.getExpiresAt())));
        }
        return result;
    }

    /**
     * First accept wins. A Redis key turns away everyone after the first worker in; the booking row
     * lock and the REQUESTED check decide for certain.
     */
    public BookingView accept(UUID workerId, UUID bookingId) {
        String gate = "booking:accept:" + bookingId;
        Boolean first = redis.opsForValue().setIfAbsent(gate, workerId.toString(), ACCEPT_GATE);
        if (!Boolean.TRUE.equals(first) && !workerId.toString().equals(redis.opsForValue().get(gate))) {
            throw new ApiException(ErrorCode.BOOKING_TAKEN, "Another worker accepted this job first.");
        }
        try {
            return tx.execute(status -> doAccept(workerId, bookingId));
        } catch (RuntimeException e) {
            redis.delete(gate);
            throw e;
        }
    }

    private BookingView doAccept(UUID workerId, UUID bookingId) {
        Booking b = bookings.findForUpdate(bookingId).orElseThrow(BookingService::notFound);
        if (b.getStatus() == BookingStatus.CANCELLED) {
            throw new ApiException(ErrorCode.OFFER_EXPIRED, "The customer cancelled this booking.");
        }
        if (b.getStatus() != BookingStatus.REQUESTED) {
            throw new ApiException(ErrorCode.BOOKING_TAKEN, "Another worker accepted this job first.");
        }
        BookingOffer offer = offers.findById(new BookingOffer.Key(bookingId, workerId))
                .filter(o -> o.isOpen(Instant.now()))
                .orElseThrow(() -> new ApiException(ErrorCode.OFFER_EXPIRED, "This job offer has expired."));
        if (!workers.canTakeJobs(workerId)) {
            throw new ApiException(ErrorCode.INVALID_STATE, "Go online to accept jobs.");
        }
        Set<UUID> busy = b.isAsap() ? bookings.busyNow(List.of(workerId))
                : bookings.busyInSlot(List.of(workerId), b.getScheduledFor());
        if (!busy.isEmpty()) {
            throw new ApiException(ErrorCode.INVALID_STATE, b.isAsap()
                    ? "Finish your current job before accepting another."
                    : "You already have a job in this time slot.");
        }
        b.assign(workerId);
        offer.close(OfferStatus.ACCEPTED);
        List<UUID> others = dispatcher.closeOpenOffers(bookingId, OfferStatus.WITHDRAWN);
        timeline.save(new BookingLog(bookingId, BookingStatus.ACCEPTED, Actor.WORKER, workerId, null));
        changed(b, Actor.WORKER, List.of());
        offersClosed(b, others);
        return toView(b, Actor.WORKER);
    }

    @Transactional
    public void decline(UUID workerId, UUID bookingId) {
        offers.findById(new BookingOffer.Key(bookingId, workerId))
                .filter(o -> o.getStatus() == OfferStatus.OFFERED)
                .ifPresent(o -> o.close(OfferStatus.DECLINED));
    }

    /** The assigned worker moves the job on: ON_THE_WAY, IN_PROGRESS, then COMPLETED. */
    @Transactional
    public BookingView advance(UUID workerId, UUID bookingId, BookingStatus target) {
        Booking b = bookings.findForUpdate(bookingId).orElseThrow(BookingService::notFound);
        if (!workerId.equals(b.getWorkerId())) {
            throw notFound();
        }
        BookingStatus from = b.getStatus();
        boolean allowed = switch (target) {
            case ON_THE_WAY -> from == BookingStatus.ACCEPTED;
            case IN_PROGRESS -> from == BookingStatus.ACCEPTED || from == BookingStatus.ON_THE_WAY;
            case COMPLETED -> from == BookingStatus.IN_PROGRESS;
            default -> false;
        };
        if (from == target) {
            return toView(b, Actor.WORKER); // a retried tap after a dropped connection
        }
        if (!allowed) {
            throw new ApiException(ErrorCode.INVALID_STATE, "This job is %s; it can't move to %s."
                    .formatted(label(from), label(target)));
        }
        switch (target) {
            case ON_THE_WAY -> b.markOnTheWay();
            case IN_PROGRESS -> b.start();
            default -> b.complete();
        }
        timeline.save(new BookingLog(bookingId, target, Actor.WORKER, workerId, null));
        changed(b, Actor.WORKER, List.of());
        return toView(b, Actor.WORKER);
    }

    /** Customer or assigned worker cancels, within the rules above. */
    @Transactional
    public BookingView cancel(UUID userId, UUID bookingId, String reason) {
        Booking b = bookings.findForUpdate(bookingId).orElseThrow(BookingService::notFound);
        Actor actor;
        if (userId.equals(b.getCustomerId())) {
            actor = Actor.CUSTOMER;
            if (!CUSTOMER_CAN_CANCEL.contains(b.getStatus())) {
                throw new ApiException(ErrorCode.INVALID_STATE, b.getStatus() == BookingStatus.IN_PROGRESS
                        ? "The job has started, so it can't be cancelled in the app. Contact HomeFixr support."
                        : "This booking is already %s.".formatted(label(b.getStatus())));
            }
        } else if (userId.equals(b.getWorkerId())) {
            actor = Actor.WORKER;
            if (!WORKER_CAN_CANCEL.contains(b.getStatus())) {
                throw new ApiException(ErrorCode.INVALID_STATE, b.getStatus() == BookingStatus.IN_PROGRESS
                        ? "You've started this job. Complete it, or contact HomeFixr support."
                        : "This job is already %s.".formatted(label(b.getStatus())));
            }
            if (blankToNull(reason) == null) {
                throw new ApiException(ErrorCode.VALIDATION_FAILED, "Tell the customer why you're cancelling.");
            }
        } else {
            throw notFound();
        }
        doCancel(b, actor, userId, reason);
        return toView(b, actor);
    }

    // --- Admins ---

    @Transactional(readOnly = true)
    public PageResponse<AdminBookingSummary> adminList(Set<BookingStatus> statuses, int page, int size) {
        Set<BookingStatus> filter = statuses == null || statuses.isEmpty() ? EnumSet.allOf(BookingStatus.class)
                : statuses;
        return PageResponse.of(bookings.findByStatusInOrderByCreatedAtDesc(filter, PageRequest.of(page, size)),
                b -> {
                    UserAccount customer = users.get(b.getCustomerId());
                    String worker = b.getWorkerId() == null ? null : users.get(b.getWorkerId()).fullName();
                    return new AdminBookingSummary(b.getId(), b.getStatus(), b.getServiceName(), b.getAddressArea(),
                            customer.fullName(), customer.phone(), worker, b.getScheduledFor(), b.getCreatedAt());
                });
    }

    @Transactional(readOnly = true)
    public AdminBookingView adminGet(UUID bookingId) {
        return toAdminView(bookings.findById(bookingId).orElseThrow(BookingService::notFound));
    }

    @Transactional
    public AdminBookingView adminCancel(UUID adminId, UUID bookingId, String reason) {
        Booking b = bookings.findForUpdate(bookingId).orElseThrow(BookingService::notFound);
        if (b.getStatus().isFinished()) {
            throw new ApiException(ErrorCode.INVALID_STATE, "This booking is already %s.".formatted(label(b.getStatus())));
        }
        doCancel(b, Actor.ADMIN, adminId, reason);
        return toAdminView(b);
    }

    /** Workers the booking could be given to: approved, with the skill and an area covering the address. */
    @Transactional(readOnly = true)
    public List<AdminCandidateView> adminCandidates(UUID bookingId) {
        Booking b = bookings.findById(bookingId).orElseThrow(BookingService::notFound);
        List<WorkerCandidate> found = workers.candidates(b.getCategoryId(), b.getLatitude(), b.getLongitude(), false,
                50).stream().filter(c -> !c.workerId().equals(b.getCustomerId())).toList();
        List<UUID> ids = found.stream().map(WorkerCandidate::workerId).toList();
        Set<UUID> busy = ids.isEmpty() ? Set.of()
                : b.isAsap() ? bookings.busyNow(ids) : bookings.busyInSlot(ids, b.getScheduledFor());
        return found.stream().map(c -> new AdminCandidateView(c.workerId(), c.fullName(), c.phone(),
                km(c.distanceMetres()), c.available(), busy.contains(c.workerId()) && !c.workerId().equals(b.getWorkerId())))
                .toList();
    }

    /** Gives the booking to a chosen worker, from REQUESTED, ACCEPTED or ON_THE_WAY. */
    @Transactional
    public AdminBookingView reassign(UUID adminId, UUID bookingId, UUID workerId) {
        Booking b = bookings.findForUpdate(bookingId).orElseThrow(BookingService::notFound);
        if (!REASSIGNABLE.contains(b.getStatus())) {
            throw new ApiException(ErrorCode.INVALID_STATE, "Only bookings that haven't started can be reassigned.");
        }
        if (workerId.equals(b.getWorkerId())) {
            throw new ApiException(ErrorCode.INVALID_STATE, "This worker already has the booking.");
        }
        boolean eligible = workers.candidates(b.getCategoryId(), b.getLatitude(), b.getLongitude(), false, 200)
                .stream().anyMatch(c -> c.workerId().equals(workerId));
        if (!eligible || workerId.equals(b.getCustomerId())) {
            throw new ApiException(ErrorCode.VALIDATION_FAILED,
                    "That worker can't take this booking: they need to be approved, have the skill and cover the address.");
        }
        UUID previous = b.getWorkerId();
        b.assign(workerId);
        List<UUID> closed = dispatcher.closeOpenOffers(bookingId, OfferStatus.WITHDRAWN);
        timeline.save(new BookingLog(bookingId, BookingStatus.ACCEPTED, Actor.ADMIN, adminId,
                previous == null ? "Assigned by HomeFixr" : "Reassigned by HomeFixr"));
        changed(b, Actor.ADMIN, previous == null ? List.of() : List.of(previous));
        offersClosed(b, closed);
        return toAdminView(b);
    }

    // --- Shared ---

    private void doCancel(Booking b, Actor actor, UUID actorId, String reason) {
        UUID worker = b.getWorkerId();
        b.cancel(actor, blankToNull(reason));
        List<UUID> closed = dispatcher.closeOpenOffers(b.getId(), OfferStatus.WITHDRAWN);
        timeline.save(new BookingLog(b.getId(), BookingStatus.CANCELLED, actor, actorId, blankToNull(reason)));
        changed(b, actor, worker == null ? List.of() : List.of(worker));
        offersClosed(b, closed);
    }

    private void changed(Booking b, Actor actor, List<UUID> alsoTell) {
        events.publishEvent(Dispatcher.message(b, BookingMessage.Type.STATUS_CHANGED, actor, alsoTell));
    }

    private void offersClosed(Booking b, List<UUID> workerIds) {
        if (!workerIds.isEmpty()) {
            events.publishEvent(Dispatcher.message(b, BookingMessage.Type.OFFERS_CLOSED, Actor.SYSTEM, workerIds));
        }
    }

    private BookingView toView(Booking b, Actor viewer) {
        boolean canCancel = viewer == Actor.CUSTOMER ? CUSTOMER_CAN_CANCEL.contains(b.getStatus())
                : WORKER_CAN_CANCEL.contains(b.getStatus());
        String customerName = viewer == Actor.WORKER ? users.get(b.getCustomerId()).fullName() : null;
        ReviewView review = b.getStatus() == BookingStatus.COMPLETED
                ? reviews.findById(b.getId()).map(r -> toReviewView(r, null)).orElse(null) : null;
        boolean canReview = viewer == Actor.CUSTOMER && b.getStatus() == BookingStatus.COMPLETED && review == null;
        return new BookingView(b.getId(), b.getStatus(), viewer, b.getServiceId(), b.getServiceName(),
                b.getBasePrice(), b.getPriceUnit(), b.getAddressLabel(), b.getAddressLine(), b.getLatitude(),
                b.getLongitude(), b.getScheduledFor(), b.getNote(), b.getCreatedAt(), b.getAcceptedAt(),
                b.getCompletedAt(), b.getCancelledBy(), b.getCancelReason(), customerName,
                b.getWorkerId() == null ? null : workers.card(b.getWorkerId()).orElse(null), canCancel, canReview,
                review, timelineOf(b));
    }

    private BookingSummary toSummary(Booking b, UUID counterpart) {
        return new BookingSummary(b.getId(), b.getStatus(), b.getServiceName(), b.getAddressLabel(),
                b.getAddressArea(), b.getScheduledFor(), b.getCreatedAt(),
                counterpart == null ? null : users.get(counterpart).fullName());
    }

    private AdminBookingView toAdminView(Booking b) {
        UserAccount customer = users.get(b.getCustomerId());
        UserAccount worker = b.getWorkerId() == null ? null : users.get(b.getWorkerId());
        List<AdminOfferView> offerViews = offers.findByIdBookingId(b.getId()).stream()
                .sorted((x, y) -> Integer.compare(x.getDistanceMetres(), y.getDistanceMetres()))
                .map(o -> new AdminOfferView(o.getWorkerId(), users.get(o.getWorkerId()).fullName(), o.getStatus(),
                        o.getRound(), km(o.getDistanceMetres()), o.getOfferedAt(), o.getExpiresAt(),
                        o.getRespondedAt()))
                .toList();
        return new AdminBookingView(b.getId(), b.getStatus(), b.getServiceName(), b.getBasePrice(), b.getPriceUnit(),
                b.getAddressLabel(), b.getAddressLine(), b.getLatitude(), b.getLongitude(), b.getScheduledFor(),
                b.getNote(), b.getCustomerId(), customer.fullName(), customer.phone(), b.getWorkerId(),
                worker == null ? null : worker.fullName(), worker == null ? null : worker.phone(),
                b.getDispatchRound(), b.getCancelledBy(), b.getCancelReason(), b.getCreatedAt(), offerViews,
                timelineOf(b));
    }

    private static ReviewView toReviewView(Review r, String customerName) {
        return new ReviewView(r.getBookingId(), r.getStars(), r.getComment(), customerName, r.getCreatedAt());
    }

    private List<BookingEventView> timelineOf(Booking b) {
        return timeline.findByBookingIdOrderByIdAsc(b.getId()).stream()
                .map(e -> new BookingEventView(e.getStatus(), e.getActor(), e.getNote(), e.getCreatedAt()))
                .toList();
    }

    private static double km(int metres) {
        return Math.round(metres / 100.0) / 10.0;
    }

    private static String label(BookingStatus s) {
        return s.name().toLowerCase().replace('_', ' ');
    }

    private static NotFoundException notFound() {
        return new NotFoundException("Booking not found.");
    }

    private static String blankToNull(String s) {
        return s == null || s.isBlank() ? null : s.strip();
    }
}
