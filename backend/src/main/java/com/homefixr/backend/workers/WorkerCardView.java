package com.homefixr.backend.workers;

import io.swagger.v3.oas.annotations.media.Schema;
import java.util.UUID;

/** What a customer sees of the worker assigned to their booking. */
public record WorkerCardView(
        UUID workerId,
        @Schema(types = {"string", "null"}) String fullName,
        @Schema(types = {"string", "null"}) UUID profilePhotoId,
        int experienceYears,
        @Schema(types = {"number", "null"}) Double ratingAverage,
        int ratingCount) {}
