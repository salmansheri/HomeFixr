package com.homefixr.backend.payments;

import io.swagger.v3.oas.annotations.media.Schema;
import java.math.BigDecimal;
import java.time.Instant;
import java.util.UUID;

public record WorkerBalanceSummary(
        UUID workerId,
        @Schema(types = {"string", "null"}) String fullName,
        String phone,
        @Schema(description = "Positive: HomeFixr owes the worker. Negative: the worker owes commission.") BigDecimal balance,
        @Schema(types = {"string", "null"}) Instant lastPayoutAt) {}
