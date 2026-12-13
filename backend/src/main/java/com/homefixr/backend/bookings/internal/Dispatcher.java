package com.homefixr.backend.bookings.internal;

import com.homefixr.backend.bookings.Actor;
import com.homefixr.backend.bookings.BookingMessage;
import com.homefixr.backend.bookings.BookingProperties;
import com.homefixr.backend.bookings.BookingStatus;
import com.homefixr.backend.bookings.OfferStatus;
import com.homefixr.backend.workers.WorkerCandidate;
import com.homefixr.backend.workers.WorkerService;
import java.time.Duration;
import java.time.Instant;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.UUID;
import java.util.function.Function;
import java.util.stream.Collectors;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

/**
 * Broadcast dispatch, first accept wins. Each round offers the booking to every matching online,
 * free worker who hasn't declined it, then waits for the offer window. Both handlers lock the
 * booking row and check the round, so a redelivered or late message does nothing.
 */
@Component
public class Dispatcher {

    private static final Logger log = LoggerFactory.getLogger(Dispatcher.class);

    private final BookingRepository bookings;
    private final BookingOfferRepository offers;
    private final BookingLogRepository timeline;
    private final WorkerService workers;
    private final BookingProperties.Dispatch config;
    private final ApplicationEventPublisher events;

    Dispatcher(BookingRepository bookings, BookingOfferRepository offers, BookingLogRepository timeline,
               WorkerService workers, BookingProperties props, ApplicationEventPublisher events) {
        this.bookings = bookings;
        this.offers = offers;
        this.timeline = timeline;
        this.workers = workers;
        this.config = props.dispatch();
        this.events = events;
    }

    public Duration offerWindow(Booking b) {
        return b.isAsap() ? config.asapOfferWindow() : config.scheduledOfferWindow();
    }

    private int maxRounds(Booking b) {
        return b.isAsap() ? config.asapRounds() : config.scheduledRounds();
    }

    /** Online, free workers who could take the booking, minus the customer and anyone who declined. */
    public List<WorkerCandidate> freeCandidates(Booking b, Set<UUID> exclude) {
        List<WorkerCandidate> found = workers.candidates(b.getCategoryId(), b.getLatitude(), b.getLongitude(), true,
                config.maxCandidates()).stream()
                .filter(c -> !c.workerId().equals(b.getCustomerId()) && !exclude.contains(c.workerId()))
                .toList();
        if (found.isEmpty()) {
            return found;
        }
        List<UUID> ids = found.stream().map(WorkerCandidate::workerId).toList();
        Set<UUID> busy = b.isAsap() ? bookings.busyNow(ids) : bookings.busyInSlot(ids, b.getScheduledFor());
        return found.stream().filter(c -> !busy.contains(c.workerId())).toList();
    }

    @Transactional
    public void runRound(UUID bookingId, int round) {
        Booking b = bookings.findForUpdate(bookingId).orElse(null);
        if (b == null || b.getStatus() != BookingStatus.REQUESTED || b.getDispatchRound() >= round) {
            return; // already handled, accepted or cancelled
        }
        b.startRound(round);
        Duration window = offerWindow(b);
        Instant expiresAt = Instant.now().plus(window);

        Map<UUID, BookingOffer> existing = offers.findByIdBookingId(bookingId).stream()
                .collect(Collectors.toMap(BookingOffer::getWorkerId, Function.identity()));
        Set<UUID> declined = existing.values().stream()
                .filter(o -> o.getStatus() == OfferStatus.DECLINED)
                .map(BookingOffer::getWorkerId)
                .collect(Collectors.toSet());

        List<UUID> offeredTo = new ArrayList<>();
        for (WorkerCandidate c : freeCandidates(b, declined)) {
            BookingOffer offer = existing.getOrDefault(c.workerId(), new BookingOffer(bookingId, c.workerId()));
            offer.open(round, c.distanceMetres(), expiresAt);
            offers.save(offer);
            offeredTo.add(c.workerId());
        }
        log.info("Dispatch round {} for booking {}: offered to {} workers", round, bookingId, offeredTo.size());

        if (!offeredTo.isEmpty()) {
            events.publishEvent(message(b, BookingMessage.Type.OFFERED, Actor.SYSTEM, offeredTo));
        }
        events.publishEvent(BookingMessaging.DispatchCommand.timeoutAfter(bookingId, round, window, b.isAsap()));
    }

    @Transactional
    public void endRound(UUID bookingId, int round) {
        Booking b = bookings.findForUpdate(bookingId).orElse(null);
        if (b == null || b.getStatus() != BookingStatus.REQUESTED || b.getDispatchRound() != round) {
            return;
        }
        List<UUID> expired = closeOpenOffers(bookingId, OfferStatus.EXPIRED);
        if (!expired.isEmpty()) {
            events.publishEvent(message(b, BookingMessage.Type.OFFERS_CLOSED, Actor.SYSTEM, expired));
        }
        if (round < maxRounds(b)) {
            events.publishEvent(BookingMessaging.DispatchCommand.round(bookingId, round + 1));
            return;
        }
        String reason = "No worker accepted in time. Please try again later.";
        b.cancel(Actor.SYSTEM, reason);
        timeline.save(new BookingLog(bookingId, BookingStatus.CANCELLED, Actor.SYSTEM, null, reason));
        events.publishEvent(message(b, BookingMessage.Type.STATUS_CHANGED, Actor.SYSTEM, List.of()));
        log.info("Booking {} cancelled: no worker accepted after {} rounds", bookingId, round);
    }

    /** Closes every still-open offer on the booking; returns the workers whose offer closed. */
    public List<UUID> closeOpenOffers(UUID bookingId, OfferStatus as) {
        List<UUID> closed = new ArrayList<>();
        for (BookingOffer o : offers.findByIdBookingIdAndStatus(bookingId, OfferStatus.OFFERED)) {
            o.close(as);
            closed.add(o.getWorkerId());
        }
        return closed;
    }

    public static BookingMessage message(Booking b, BookingMessage.Type type, Actor actor, List<UUID> workerIds) {
        return new BookingMessage(type, b.getId(), b.getStatus(), actor, b.getCustomerId(), b.getWorkerId(),
                List.copyOf(workerIds), b.getServiceName(), b.getScheduledFor(), Instant.now());
    }
}
