package com.homefixr.backend.payments;

/** Worker ledger entries; see V7__payments_reviews.sql for the sign of each. */
public enum LedgerType { EARNING, COMMISSION, REFUND, PAYOUT, SETTLEMENT }
