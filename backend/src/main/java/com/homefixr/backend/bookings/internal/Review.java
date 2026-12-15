package com.homefixr.backend.bookings.internal;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.time.Instant;
import java.util.UUID;
import org.hibernate.annotations.CreationTimestamp;

/** One review per completed booking, written by its customer. Reviews can't be edited. */
@Entity
@Table(name = "reviews")
public class Review {

    @Id
    @Column(name = "booking_id")
    private UUID bookingId;

    @Column(name = "worker_id", nullable = false, updatable = false)
    private UUID workerId;

    @Column(name = "customer_id", nullable = false, updatable = false)
    private UUID customerId;

    @Column(nullable = false, updatable = false)
    private short stars;

    @Column(length = 500, updatable = false)
    private String comment;

    @CreationTimestamp
    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt;

    protected Review() {}

    public Review(UUID bookingId, UUID workerId, UUID customerId, int stars, String comment) {
        this.bookingId = bookingId;
        this.workerId = workerId;
        this.customerId = customerId;
        this.stars = (short) stars;
        this.comment = comment;
    }

    public UUID getBookingId() { return bookingId; }
    public UUID getWorkerId() { return workerId; }
    public UUID getCustomerId() { return customerId; }
    public int getStars() { return stars; }
    public String getComment() { return comment; }
    public Instant getCreatedAt() { return createdAt; }
}
