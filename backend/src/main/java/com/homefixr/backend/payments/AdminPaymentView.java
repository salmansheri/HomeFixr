package com.homefixr.backend.payments;

import io.swagger.v3.oas.annotations.media.Schema;
import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;
import java.util.UUID;

public record AdminPaymentView(
        UUID id,
        String receiptNumber,
        UUID bookingId,
        String serviceName,
        UUID customerId,
        @Schema(types = {"string", "null"}) String customerName,
        String customerPhone,
        UUID workerId,
        @Schema(types = {"string", "null"}) String workerName,
        String workerPhone,
        BigDecimal amount,
        PaymentMethod method,
        PaymentStatus status,
        @Schema(types = {"number", "null"}) BigDecimal commissionPercent,
        @Schema(types = {"number", "null"}) BigDecimal commissionAmount,
        BigDecimal refundedAmount,
        @Schema(description = "What can still be refunded") BigDecimal refundable,
        @Schema(types = {"string", "null"}) String gatewayLinkId,
        @Schema(types = {"string", "null"}) String gatewayPaymentId,
        @Schema(types = {"string", "null"}) Instant paidAt,
        Instant createdAt,
        List<RefundView> refunds) {}
