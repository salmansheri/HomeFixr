package com.homefixr.backend.payments;

import io.swagger.v3.oas.annotations.media.Schema;
import java.math.BigDecimal;
import java.time.Instant;
import java.util.UUID;

public record RefundView(
        UUID id,
        BigDecimal amount,
        String reason,
        @Schema(types = {"string", "null"}, description = "Razorpay refund id; null for cash payments") String gatewayRefundId,
        @Schema(types = {"string", "null"}) String createdByName,
        Instant createdAt) {}
