package com.homefixr.backend.payments;

import io.swagger.v3.oas.annotations.media.Schema;
import java.math.BigDecimal;
import java.time.Instant;

/** Commission taken from each payment, applied at the moment a payment is made. */
public record CommissionView(
        BigDecimal percent,
        Instant updatedAt,
        @Schema(types = {"string", "null"}) String updatedByName) {}
