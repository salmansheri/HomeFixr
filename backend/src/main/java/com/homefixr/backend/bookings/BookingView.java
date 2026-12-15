package com.homefixr.backend.bookings;

import com.homefixr.backend.catalog.PriceUnit;
import com.homefixr.backend.workers.WorkerCardView;
import io.swagger.v3.oas.annotations.media.Schema;
import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;
import java.util.UUID;

/** A booking as its customer or its assigned worker sees it. {@code basePrice} is in INR. */
public record BookingView(
        UUID id,
        BookingStatus status,
        @Schema(description = "Whether the caller is this booking's customer or its worker") Actor viewerRole,
        Long serviceId,
        String serviceName,
        BigDecimal basePrice,
        PriceUnit priceUnit,
        String addressLabel,
        String addressLine,
        double latitude,
        double longitude,
        @Schema(types = {"string", "null"}, description = "Start of the chosen slot; null means as soon as possible") Instant scheduledFor,
        @Schema(types = {"string", "null"}) String note,
        Instant createdAt,
        @Schema(types = {"string", "null"}) Instant acceptedAt,
        @Schema(types = {"string", "null"}) Instant completedAt,
        @Schema(types = {"string", "null"}) Actor cancelledBy,
        @Schema(types = {"string", "null"}) String cancelReason,
        @Schema(types = {"string", "null"}) String customerName,
        @Schema(nullable = true) WorkerCardView worker,
        boolean canCancel,
        @Schema(description = "Customer only: whether they can still review this booking") boolean canReview,
        @Schema(nullable = true) ReviewView review,
        List<BookingEventView> timeline) {}
