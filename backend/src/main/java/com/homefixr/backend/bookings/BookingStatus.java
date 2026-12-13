package com.homefixr.backend.bookings;

/** REQUESTED → ACCEPTED → ON_THE_WAY → IN_PROGRESS → COMPLETED, or CANCELLED before completion. */
public enum BookingStatus {
    REQUESTED,
    ACCEPTED,
    ON_THE_WAY,
    IN_PROGRESS,
    COMPLETED,
    CANCELLED;

    /** A worker is assigned and the job isn't finished. */
    public boolean isActiveJob() {
        return this == ACCEPTED || this == ON_THE_WAY || this == IN_PROGRESS;
    }

    public boolean isFinished() {
        return this == COMPLETED || this == CANCELLED;
    }
}
