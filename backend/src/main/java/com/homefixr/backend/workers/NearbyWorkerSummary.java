package com.homefixr.backend.workers;

import io.swagger.v3.oas.annotations.media.Schema;
import java.util.UUID;

/** One result of the "workers near me" search. */
public record NearbyWorkerSummary(
        UUID workerId,
        @Schema(types = {"string", "null"}) String fullName,
        @Schema(types = {"string", "null"}) UUID profilePhotoId,
        int experienceYears,
        @Schema(description = "Straight-line distance from the search point, in km, one decimal") double distanceKm,
        @Schema(types = {"number", "null"}, description = "Average stars (1 to 5), null before the first review") Double ratingAverage,
        int ratingCount) {}
