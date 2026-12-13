package com.homefixr.backend.bookings;

import java.time.Instant;

/** A bookable time window. */
public record SlotView(Instant start, Instant end) {}
