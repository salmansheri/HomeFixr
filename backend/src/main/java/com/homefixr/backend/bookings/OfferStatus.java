package com.homefixr.backend.bookings;

/** A job offer sent to one worker during dispatch. */
public enum OfferStatus {
    OFFERED,
    DECLINED,
    EXPIRED,
    ACCEPTED,
    /** Another worker accepted first, or the booking was cancelled. */
    WITHDRAWN
}
