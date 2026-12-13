package com.homefixr.backend.bookings;

import io.swagger.v3.oas.annotations.media.Schema;
import java.time.Instant;
import java.util.UUID;

/** A row in the customer's bookings or the worker's jobs. */
public record BookingSummary(
        UUID id,
        BookingStatus status,
        String serviceName,
        String addressLabel,
        String addressArea,
        @Schema(types = {"string", "null"}) Instant scheduledFor,
        Instant createdAt,
        @Schema(types = {"string", "null"}, description = "The worker's name for customers, the customer's for workers") String counterpartName) {}
