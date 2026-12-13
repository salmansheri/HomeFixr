package com.homefixr.backend.bookings.internal;

import com.homefixr.backend.bookings.Actor;
import com.homefixr.backend.bookings.BookingStatus;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.time.Instant;
import java.util.UUID;
import org.hibernate.annotations.CreationTimestamp;

/** One entry in a booking's timeline. */
@Entity
@Table(name = "booking_events")
public class BookingLog {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "booking_id", nullable = false, updatable = false)
    private UUID bookingId;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 12, updatable = false)
    private BookingStatus status;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 10, updatable = false)
    private Actor actor;

    @Column(name = "actor_id", updatable = false)
    private UUID actorId;

    @Column(length = 300, updatable = false)
    private String note;

    @CreationTimestamp
    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt;

    protected BookingLog() {}

    public BookingLog(UUID bookingId, BookingStatus status, Actor actor, UUID actorId, String note) {
        this.bookingId = bookingId;
        this.status = status;
        this.actor = actor;
        this.actorId = actorId;
        this.note = note;
    }

    public BookingStatus getStatus() { return status; }
    public Actor getActor() { return actor; }
    public UUID getActorId() { return actorId; }
    public String getNote() { return note; }
    public Instant getCreatedAt() { return createdAt; }
}
