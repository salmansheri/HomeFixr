package com.homefixr.backend.bookings;

import com.homefixr.backend.catalog.PriceUnit;
import io.swagger.v3.oas.annotations.media.Schema;
import java.math.BigDecimal;
import java.time.Instant;
import java.util.UUID;

/** An open job offer for a worker. The exact address is shown only after accepting. */
public record OfferView(
        UUID bookingId,
        String serviceName,
        BigDecimal basePrice,
        PriceUnit priceUnit,
        @Schema(description = "City and pincode") String area,
        double distanceKm,
        @Schema(types = {"string", "null"}) Instant scheduledFor,
        @Schema(types = {"string", "null"}) String note,
        Instant offeredAt,
        Instant expiresAt) {}
