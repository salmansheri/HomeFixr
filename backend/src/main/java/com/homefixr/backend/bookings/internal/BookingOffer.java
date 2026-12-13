package com.homefixr.backend.bookings.internal;

import com.homefixr.backend.bookings.OfferStatus;
import jakarta.persistence.Column;
import jakarta.persistence.Embeddable;
import jakarta.persistence.EmbeddedId;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.Table;
import java.io.Serializable;
import java.time.Instant;
import java.util.UUID;

/** A booking offered to one worker. A later dispatch round re-opens the same row. */
@Entity
@Table(name = "booking_offers")
public class BookingOffer {

    @Embeddable
    public record Key(@Column(name = "booking_id") UUID bookingId, @Column(name = "worker_id") UUID workerId)
            implements Serializable {}

    @EmbeddedId
    private Key id;

    @Column(nullable = false)
    private short round;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 10)
    private OfferStatus status;

    @Column(name = "distance_m", nullable = false)
    private int distanceMetres;

    @Column(name = "offered_at", nullable = false)
    private Instant offeredAt;

    @Column(name = "expires_at", nullable = false)
    private Instant expiresAt;

    @Column(name = "responded_at")
    private Instant respondedAt;

    protected BookingOffer() {}

    public BookingOffer(UUID bookingId, UUID workerId) {
        this.id = new Key(bookingId, workerId);
    }

    public void open(int round, int distanceMetres, Instant expiresAt) {
        this.round = (short) round;
        this.status = OfferStatus.OFFERED;
        this.distanceMetres = distanceMetres;
        this.offeredAt = Instant.now();
        this.expiresAt = expiresAt;
        this.respondedAt = null;
    }

    public void close(OfferStatus status) {
        this.status = status;
        this.respondedAt = Instant.now();
    }

    public boolean isOpen(Instant now) {
        return status == OfferStatus.OFFERED && expiresAt.isAfter(now);
    }

    public UUID getBookingId() { return id.bookingId(); }
    public UUID getWorkerId() { return id.workerId(); }
    public int getRound() { return round; }
    public OfferStatus getStatus() { return status; }
    public int getDistanceMetres() { return distanceMetres; }
    public Instant getOfferedAt() { return offeredAt; }
    public Instant getExpiresAt() { return expiresAt; }
    public Instant getRespondedAt() { return respondedAt; }
}
