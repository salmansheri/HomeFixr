package com.homefixr.backend.bookings;

import io.swagger.v3.oas.annotations.media.Schema;
import java.time.Instant;
import java.util.List;
import java.util.UUID;

/** The chat on a booking, as one side sees it. */
public record BookingChatView(
        UUID bookingId,
        @Schema(description = "Whether new messages can be sent: only while a worker is assigned and the job isn't finished") boolean canSend,
        @Schema(types = {"string", "null"}, description = "The worker's name for the customer, the customer's for the worker") String counterpartName,
        @Schema(description = "Oldest first, the latest 200") List<ChatLineView> messages) {

    public record ChatLineView(long id, boolean mine, String body, Instant createdAt) {}
}
