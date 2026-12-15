package com.homefixr.backend.payments.internal;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.math.BigDecimal;
import java.time.Instant;
import java.util.UUID;
import org.hibernate.annotations.CreationTimestamp;

@Entity
@Table(name = "refunds")
public class Refund {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @Column(name = "payment_id", nullable = false, updatable = false)
    private UUID paymentId;

    @Column(nullable = false, updatable = false, precision = 10, scale = 2)
    private BigDecimal amount;

    @Column(nullable = false, updatable = false, length = 300)
    private String reason;

    @Column(name = "gateway_refund_id", updatable = false, length = 40)
    private String gatewayRefundId;

    @Column(name = "created_by", nullable = false, updatable = false)
    private UUID createdBy;

    @CreationTimestamp
    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt;

    protected Refund() {}

    public Refund(UUID paymentId, BigDecimal amount, String reason, String gatewayRefundId, UUID createdBy) {
        this.paymentId = paymentId;
        this.amount = amount;
        this.reason = reason;
        this.gatewayRefundId = gatewayRefundId;
        this.createdBy = createdBy;
    }

    public UUID getId() { return id; }
    public BigDecimal getAmount() { return amount; }
    public String getReason() { return reason; }
    public String getGatewayRefundId() { return gatewayRefundId; }
    public UUID getCreatedBy() { return createdBy; }
    public Instant getCreatedAt() { return createdAt; }
}
