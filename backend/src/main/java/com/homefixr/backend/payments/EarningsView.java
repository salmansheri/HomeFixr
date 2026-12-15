package com.homefixr.backend.payments;

import java.math.BigDecimal;
import java.util.List;
import java.util.UUID;

/**
 * A worker's balance and latest ledger entries (payouts are the PAYOUT entries). A positive balance
 * is what HomeFixr owes the worker; negative is commission the worker owes on cash jobs.
 */
public record EarningsView(UUID workerId, BigDecimal balance, List<LedgerEntryView> entries) {}
