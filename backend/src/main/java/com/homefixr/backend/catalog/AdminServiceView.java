package com.homefixr.backend.catalog;

import io.swagger.v3.oas.annotations.media.Schema;
import java.math.BigDecimal;
import java.time.Instant;

/** A service as admins manage it, including hidden ones. {@code basePrice} is in INR. */
public record AdminServiceView(
        Long id,
        Long categoryId,
        String categoryName,
        String slug,
        String name,
        @Schema(types = {"string", "null"}) String description,
        BigDecimal basePrice,
        PriceUnit priceUnit,
        int sortOrder,
        boolean active,
        Instant updatedAt) {}
