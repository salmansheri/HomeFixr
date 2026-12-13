package com.homefixr.backend.bookings;

import io.swagger.v3.oas.annotations.media.Schema;
import java.time.Instant;
import java.util.UUID;

public record AdminOfferView(
        UUID workerId,
        @Schema(types = {"string", "null"}) String workerName,
        OfferStatus status,
        int round,
        double distanceKm,
        Instant offeredAt,
        Instant expiresAt,
        @Schema(types = {"string", "null"}) Instant respondedAt) {}
