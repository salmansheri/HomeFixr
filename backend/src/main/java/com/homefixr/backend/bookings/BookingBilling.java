package com.homefixr.backend.bookings;

import com.homefixr.backend.catalog.PriceUnit;
import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;
import java.util.UUID;

/** What the payments module needs to know about a booking to bill it. */
public record BookingBilling(
        UUID bookingId,
        UUID customerId,
        UUID workerId,
        BookingStatus status,
        String serviceName,
        String addressLabel,
        BigDecimal basePrice,
        PriceUnit priceUnit,
        Instant scheduledFor,
        Instant startedAt,
        Instant completedAt) {

    /**
     * Tells customer and worker a payment changed. {@code actor}: CUSTOMER paid online, WORKER confirmed
     * cash, ADMIN refunded.
     */
    public BookingMessage paymentMessage(Actor actor) {
        return new BookingMessage(BookingMessage.Type.PAYMENT_UPDATED, bookingId, status, actor, customerId,
                workerId, List.of(), serviceName, scheduledFor, Instant.now());
    }
}
