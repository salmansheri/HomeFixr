package com.homefixr.backend.payments;

import io.swagger.v3.oas.annotations.media.Schema;
import java.math.BigDecimal;
import java.time.Instant;
import java.util.UUID;

/** A worker ledger line. {@code amount} is signed: positive adds to what HomeFixr owes the worker. */
public record LedgerEntryView(
        long id,
        LedgerType type,
        BigDecimal amount,
        @Schema(types = {"string", "null"}) UUID bookingId,
        @Schema(types = {"string", "null"}) String reference,
        @Schema(types = {"string", "null"}) String note,
        Instant createdAt) {}
