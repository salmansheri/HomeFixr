package com.homefixr.backend.payments;

import io.swagger.v3.oas.annotations.media.Schema;
import java.math.BigDecimal;
import java.time.Instant;
import java.util.UUID;

public record AdminPaymentSummary(
        UUID id,
        String receiptNumber,
        UUID bookingId,
        String serviceName,
        @Schema(types = {"string", "null"}) String customerName,
        @Schema(types = {"string", "null"}) String workerName,
        BigDecimal amount,
        PaymentMethod method,
        PaymentStatus status,
        @Schema(types = {"number", "null"}) BigDecimal commissionAmount,
        BigDecimal refundedAmount,
        @Schema(types = {"string", "null"}) Instant paidAt,
        Instant createdAt) {}
