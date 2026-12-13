package com.homefixr.backend.bookings;

import com.homefixr.backend.catalog.PriceUnit;
import io.swagger.v3.oas.annotations.media.Schema;
import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;
import java.util.UUID;

/** Everything about a booking, for the admin panel. */
public record AdminBookingView(
        UUID id,
        BookingStatus status,
        String serviceName,
        BigDecimal basePrice,
        PriceUnit priceUnit,
        String addressLabel,
        String addressLine,
        double latitude,
        double longitude,
        @Schema(types = {"string", "null"}) Instant scheduledFor,
        @Schema(types = {"string", "null"}) String note,
        UUID customerId,
        @Schema(types = {"string", "null"}) String customerName,
        String customerPhone,
        @Schema(types = {"string", "null"}) UUID workerId,
        @Schema(types = {"string", "null"}) String workerName,
        @Schema(types = {"string", "null"}) String workerPhone,
        int dispatchRound,
        @Schema(types = {"string", "null"}) Actor cancelledBy,
        @Schema(types = {"string", "null"}) String cancelReason,
        Instant createdAt,
        List<AdminOfferView> offers,
        List<BookingEventView> timeline) {}
