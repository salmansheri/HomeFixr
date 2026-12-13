package com.homefixr.backend.bookings;

import io.swagger.v3.oas.annotations.media.Schema;
import java.time.Instant;

/** One step in a booking's timeline. */
public record BookingEventView(BookingStatus status, Actor actor, @Schema(types = {"string", "null"}) String note, Instant at) {}
