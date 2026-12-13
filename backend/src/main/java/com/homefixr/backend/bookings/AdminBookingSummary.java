package com.homefixr.backend.bookings;

import io.swagger.v3.oas.annotations.media.Schema;
import java.time.Instant;
import java.util.UUID;

public record AdminBookingSummary(
        UUID id,
        BookingStatus status,
        String serviceName,
        String addressArea,
        @Schema(types = {"string", "null"}) String customerName,
        String customerPhone,
        @Schema(types = {"string", "null"}) String workerName,
        @Schema(types = {"string", "null"}) Instant scheduledFor,
        Instant createdAt) {}
