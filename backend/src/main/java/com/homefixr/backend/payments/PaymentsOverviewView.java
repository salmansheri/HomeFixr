package com.homefixr.backend.payments;

import java.math.BigDecimal;

/** All-time totals in INR. */
public record PaymentsOverviewView(
        long paidCount,
        BigDecimal collectedOnline,
        BigDecimal collectedCash,
        BigDecimal commission,
        BigDecimal refunded,
        BigDecimal owedToWorkers,
        BigDecimal owedByWorkers,
        BigDecimal commissionPercent) {}
