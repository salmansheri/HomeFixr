package com.homefixr.backend.catalog;

import io.swagger.v3.oas.annotations.media.Schema;
import java.math.BigDecimal;

/** A bookable service as customers see it. {@code basePrice} is in INR. */
public record ServiceSummary(
        Long id,
        String slug,
        String name,
        @Schema(types = {"string", "null"}) String description,
        BigDecimal basePrice,
        PriceUnit priceUnit,
        CategorySummary category) {}
