package com.homefixr.backend.bookings.internal;

import com.homefixr.backend.bookings.Actor;
import com.homefixr.backend.bookings.BookingStatus;
import com.homefixr.backend.catalog.PriceUnit;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import jakarta.persistence.Version;
import java.math.BigDecimal;
import java.time.Instant;
import java.util.UUID;
import org.hibernate.annotations.CreationTimestamp;
import org.hibernate.annotations.UpdateTimestamp;

/**
 * A customer's booking. Service, price and address are copied in at creation. Status changes go
 * through the methods here; callers check who may make them (see BookingService).
 */
@Entity
@Table(name = "bookings")
public class Booking {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @Column(name = "customer_id", nullable = false, updatable = false)
    private UUID customerId;

    @Column(name = "worker_id")
    private UUID workerId;

    @Column(name = "service_id", nullable = false, updatable = false)
    private Long serviceId;

    @Column(name = "category_id", nullable = false, updatable = false)
    private Long categoryId;

    @Column(name = "service_name", nullable = false, updatable = false, length = 120)
    private String serviceName;

    @Column(name = "base_price", nullable = false, updatable = false, precision = 10, scale = 2)
    private BigDecimal basePrice;

    @Enumerated(EnumType.STRING)
    @Column(name = "price_unit", nullable = false, updatable = false, length = 10)
    private PriceUnit priceUnit;

    @Column(name = "address_line", nullable = false, updatable = false, length = 600)
    private String addressLine;

    @Column(name = "address_label", nullable = false, updatable = false, length = 10)
    private String addressLabel;

    @Column(name = "address_area", nullable = false, updatable = false, length = 100)
    private String addressArea;

    @Column(nullable = false, updatable = false)
    private double latitude;

    @Column(nullable = false, updatable = false)
    private double longitude;

    @Column(name = "scheduled_for", updatable = false)
    private Instant scheduledFor;

    @Column(length = 500, updatable = false)
    private String note;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 12)
    private BookingStatus status = BookingStatus.REQUESTED;

    @Column(name = "dispatch_round", nullable = false)
    private short dispatchRound;

    @Enumerated(EnumType.STRING)
    @Column(name = "cancelled_by", length = 10)
    private Actor cancelledBy;

    @Column(name = "cancel_reason", length = 300)
    private String cancelReason;

    @Column(name = "accepted_at")
    private Instant acceptedAt;

    @Column(name = "on_the_way_at")
    private Instant onTheWayAt;

    @Column(name = "started_at")
    private Instant startedAt;

    @Column(name = "completed_at")
    private Instant completedAt;

    @Column(name = "cancelled_at")
    private Instant cancelledAt;

    @CreationTimestamp
    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt;

    @UpdateTimestamp
    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt;

    @Version
    @Column(nullable = false)
    private int version;

    protected Booking() {}

    public Booking(UUID customerId, Long serviceId, Long categoryId, String serviceName, BigDecimal basePrice,
                   PriceUnit priceUnit, String addressLine, String addressLabel, String addressArea, double latitude,
                   double longitude, Instant scheduledFor, String note) {
        this.customerId = customerId;
        this.serviceId = serviceId;
        this.categoryId = categoryId;
        this.serviceName = serviceName;
        this.basePrice = basePrice;
        this.priceUnit = priceUnit;
        this.addressLine = addressLine;
        this.addressLabel = addressLabel;
        this.addressArea = addressArea;
        this.latitude = latitude;
        this.longitude = longitude;
        this.scheduledFor = scheduledFor;
        this.note = note;
    }

    public void startRound(int round) {
        dispatchRound = (short) round;
    }

    /** A worker accepted (or an admin assigned one). Allowed from REQUESTED, ACCEPTED or ON_THE_WAY. */
    public void assign(UUID workerId) {
        this.workerId = workerId;
        this.status = BookingStatus.ACCEPTED;
        this.acceptedAt = Instant.now();
        this.onTheWayAt = null;
    }

    public void markOnTheWay() {
        status = BookingStatus.ON_THE_WAY;
        onTheWayAt = Instant.now();
    }

    public void start() {
        status = BookingStatus.IN_PROGRESS;
        startedAt = Instant.now();
    }

    public void complete() {
        status = BookingStatus.COMPLETED;
        completedAt = Instant.now();
    }

    public void cancel(Actor by, String reason) {
        status = BookingStatus.CANCELLED;
        cancelledBy = by;
        cancelReason = reason;
        cancelledAt = Instant.now();
    }

    public boolean isAsap() {
        return scheduledFor == null;
    }

    public UUID getId() { return id; }
    public UUID getCustomerId() { return customerId; }
    public UUID getWorkerId() { return workerId; }
    public Long getServiceId() { return serviceId; }
    public Long getCategoryId() { return categoryId; }
    public String getServiceName() { return serviceName; }
    public BigDecimal getBasePrice() { return basePrice; }
    public PriceUnit getPriceUnit() { return priceUnit; }
    public String getAddressLine() { return addressLine; }
    public String getAddressLabel() { return addressLabel; }
    public String getAddressArea() { return addressArea; }
    public double getLatitude() { return latitude; }
    public double getLongitude() { return longitude; }
    public Instant getScheduledFor() { return scheduledFor; }
    public String getNote() { return note; }
    public BookingStatus getStatus() { return status; }
    public int getDispatchRound() { return dispatchRound; }
    public Actor getCancelledBy() { return cancelledBy; }
    public String getCancelReason() { return cancelReason; }
    public Instant getAcceptedAt() { return acceptedAt; }
    public Instant getOnTheWayAt() { return onTheWayAt; }
    public Instant getStartedAt() { return startedAt; }
    public Instant getCompletedAt() { return completedAt; }
    public Instant getCancelledAt() { return cancelledAt; }
    public Instant getCreatedAt() { return createdAt; }
}
