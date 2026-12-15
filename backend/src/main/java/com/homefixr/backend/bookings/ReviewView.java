package com.homefixr.backend.bookings;

import io.swagger.v3.oas.annotations.media.Schema;
import java.time.Instant;
import java.util.UUID;

/** A customer's review of the worker on one completed booking. */
public record ReviewView(
        UUID bookingId,
        @Schema(minimum = "1", maximum = "5") int stars,
        @Schema(types = {"string", "null"}) String comment,
        @Schema(types = {"string", "null"}, description = "The customer's name, for public lists") String customerName,
        Instant createdAt) {}
