package com.homefixr.backend.workers;

import io.swagger.v3.oas.annotations.media.Schema;
import com.homefixr.backend.catalog.CategorySummary;
import java.time.Instant;
import java.util.List;
import java.util.UUID;

/** A worker's registration as shown to the worker and to admins. */
public record WorkerProfileView(
        UUID userId,
        @Schema(types = {"string", "null"}) String fullName,
        String phone,
        @Schema(types = {"string", "null"}) String bio,
        int experienceYears,
        List<CategorySummary> skills,
        double baseLatitude,
        double baseLongitude,
        int serviceRadiusKm,
        @Schema(types = {"string", "null"}) UUID profilePhotoId,
        UUID idDocumentId,
        List<UUID> photoIds,
        VerificationStatus verificationStatus,
        @Schema(types = {"string", "null"}) String rejectionReason,
        Instant submittedAt,
        @Schema(types = {"string", "null"}) Instant reviewedAt,
        boolean available,
        @Schema(types = {"number", "null"}, description = "Average stars (1 to 5), null before the first review") Double ratingAverage,
        int ratingCount) {}
