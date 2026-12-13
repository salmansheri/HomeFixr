package com.homefixr.backend.bookings;

import io.swagger.v3.oas.annotations.media.Schema;
import java.util.UUID;

/** A worker an admin could assign the booking to. */
public record AdminCandidateView(
        UUID workerId,
        @Schema(types = {"string", "null"}) String fullName,
        String phone,
        double distanceKm,
        boolean available,
        @Schema(description = "Already on a job at this time") boolean busy) {}
