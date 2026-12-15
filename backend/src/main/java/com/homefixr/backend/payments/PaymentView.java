package com.homefixr.backend.payments;

import com.homefixr.backend.catalog.PriceUnit;
import io.swagger.v3.oas.annotations.media.Schema;
import java.math.BigDecimal;
import java.time.Instant;
import java.util.UUID;

/**
 * A completed booking's payment, for its customer or worker; once paid it doubles as the receipt.
 * Amounts are INR.
 */
public record PaymentView(
        UUID bookingId,
        PaymentStatus status,
        @Schema(types = {"string", "null"}, description = "Null until paid, unless an online payment was started") PaymentMethod method,
        @Schema(description = "What the customer pays: the base price, or base price times billedHours") BigDecimal amount,
        String serviceName,
        BigDecimal basePrice,
        PriceUnit priceUnit,
        @Schema(types = {"integer", "null"}, description = "Hours charged, rounded up (minimum 1); null for per-visit prices") Integer billedHours,
        String addressLabel,
        @Schema(types = {"string", "null"}) Instant completedAt,
        @Schema(types = {"string", "null"}) String customerName,
        @Schema(types = {"string", "null"}) String workerName,
        @Schema(types = {"string", "null"}, description = "Set once paid, e.g. HF-000042") String receiptNumber,
        @Schema(types = {"string", "null"}) Instant paidAt,
        BigDecimal refundedAmount,
        @Schema(types = {"number", "null"}, description = "Worker only: HomeFixr's commission on this job") BigDecimal commissionAmount,
        @Schema(types = {"number", "null"}, description = "Worker only: amount minus commission and refunds") BigDecimal workerEarning) {}
