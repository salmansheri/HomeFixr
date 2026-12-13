package com.homefixr.backend.bookings;

/** Who changed a booking. SYSTEM is dispatch itself, e.g. when no worker accepts in time. */
public enum Actor {
    CUSTOMER,
    WORKER,
    ADMIN,
    SYSTEM
}
