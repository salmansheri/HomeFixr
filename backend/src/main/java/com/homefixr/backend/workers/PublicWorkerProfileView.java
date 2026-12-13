package com.homefixr.backend.workers;

import com.homefixr.backend.catalog.CategorySummary;
import io.swagger.v3.oas.annotations.media.Schema;
import java.time.Instant;
import java.util.List;
import java.util.UUID;

/** An approved worker as customers see them: no phone number, ID document or exact base location. */
public record PublicWorkerProfileView(
        UUID workerId,
        @Schema(types = {"string", "null"}) String fullName,
        @Schema(types = {"string", "null"}) String bio,
        int experienceYears,
        List<CategorySummary> skills,
        @Schema(types = {"string", "null"}) UUID profilePhotoId,
        List<UUID> photoIds,
        boolean available,
        @Schema(types = {"number", "null"}, description = "Average stars (1 to 5), null before the first review") Double ratingAverage,
        int ratingCount,
        @Schema(description = "When HomeFixr approved the worker") Instant verifiedAt) {}
