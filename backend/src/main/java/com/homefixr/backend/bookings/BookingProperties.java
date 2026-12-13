package com.homefixr.backend.bookings;

import java.time.Duration;
import org.springframework.boot.context.properties.ConfigurationProperties;

/** {@code homefixr.bookings.*}: dispatch timing and bookable slots. */
@ConfigurationProperties("homefixr.bookings")
public record BookingProperties(Dispatch dispatch, Slots slots, int maxActivePerCustomer) {

    /**
     * Each round offers the booking to every matching online worker for {@code offerWindow}; if nobody
     * accepts, the next round re-offers it (including workers who came online since) until
     * {@code rounds} run out and the booking is cancelled.
     */
    public record Dispatch(Duration asapOfferWindow, int asapRounds, Duration scheduledOfferWindow,
                           int scheduledRounds, int maxCandidates) {}

    /** Slots start on the hour from {@code firstStartHour} to {@code lastStartHour}, local time. */
    public record Slots(String timeZone, int firstStartHour, int lastStartHour, int lengthHours, int daysAhead,
                        Duration minLead) {}
}
