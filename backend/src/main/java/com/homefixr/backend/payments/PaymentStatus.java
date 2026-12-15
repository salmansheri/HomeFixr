package com.homefixr.backend.payments;

/** Where a booking's payment stands. DUE: nothing received yet. */
public enum PaymentStatus { DUE, PAID, PARTIALLY_REFUNDED, REFUNDED }
