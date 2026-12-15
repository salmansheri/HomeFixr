package com.homefixr.backend.bookings.internal;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.time.Instant;
import java.util.UUID;

/** A chat message on a booking, between its customer and assigned worker. */
@Entity
@Table(name = "booking_messages")
public class BookingChatMessage {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "booking_id", nullable = false, updatable = false)
    private UUID bookingId;

    @Column(name = "sender_id", nullable = false, updatable = false)
    private UUID senderId;

    @Column(nullable = false, length = 1000, updatable = false)
    private String body;

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt;

    protected BookingChatMessage() {}

    public BookingChatMessage(UUID bookingId, UUID senderId, String body) {
        this.bookingId = bookingId;
        this.senderId = senderId;
        this.body = body;
        this.createdAt = Instant.now();
    }

    public Long getId() { return id; }
    public UUID getSenderId() { return senderId; }
    public String getBody() { return body; }
    public Instant getCreatedAt() { return createdAt; }
}
