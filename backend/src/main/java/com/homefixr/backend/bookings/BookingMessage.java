package com.homefixr.backend.bookings;

import java.time.Instant;
import java.util.List;
import java.util.UUID;

/**
 * Published on the {@code homefixr.bookings} topic exchange after each change commits, with routing
 * key {@code booking.<type>}. Carries everything consumers (push, realtime) need to reach people.
 *
 * <p>PAYMENT_UPDATED: a payment on a completed booking was made or refunded (reaches customer and worker).
 * CHAT_MESSAGE: the customer or worker sent a chat message; actor is the sender.
 *
 * @param workerIds STATUS_CHANGED: workers to tell besides {@code workerId} (e.g. one who was replaced);
 *                  OFFERED: the workers who got the offer; OFFERS_CLOSED: workers whose offer went away
 */
public record BookingMessage(
        Type type,
        UUID bookingId,
        BookingStatus status,
        Actor actor,
        UUID customerId,
        UUID workerId,
        List<UUID> workerIds,
        String serviceName,
        Instant scheduledFor,
        Instant occurredAt) {

    public enum Type { STATUS_CHANGED, OFFERED, OFFERS_CLOSED, PAYMENT_UPDATED, CHAT_MESSAGE }

    public static final String EXCHANGE = "homefixr.bookings";

    public String routingKey() {
        return "booking." + type.name().toLowerCase();
    }
}
