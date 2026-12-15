package com.homefixr.backend.payments.internal;

import com.homefixr.backend.payments.LedgerType;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.math.BigDecimal;
import java.time.Instant;
import java.util.UUID;
import org.hibernate.annotations.CreationTimestamp;

/** One line of a worker's earnings ledger. Entries are never changed; corrections are new entries. */
@Entity
@Table(name = "worker_ledger")
public class LedgerEntry {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "worker_id", nullable = false, updatable = false)
    private UUID workerId;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, updatable = false, length = 12)
    private LedgerType type;

    @Column(nullable = false, updatable = false, precision = 10, scale = 2)
    private BigDecimal amount;

    @Column(name = "payment_id", updatable = false)
    private UUID paymentId;

    @Column(updatable = false, length = 100)
    private String reference;

    @Column(updatable = false, length = 300)
    private String note;

    @Column(name = "created_by", updatable = false)
    private UUID createdBy;

    @CreationTimestamp
    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt;

    protected LedgerEntry() {}

    public LedgerEntry(UUID workerId, LedgerType type, BigDecimal amount, UUID paymentId, String reference,
                       String note, UUID createdBy) {
        this.workerId = workerId;
        this.type = type;
        this.amount = amount;
        this.paymentId = paymentId;
        this.reference = reference;
        this.note = note;
        this.createdBy = createdBy;
    }

    public Long getId() { return id; }
    public UUID getWorkerId() { return workerId; }
    public LedgerType getType() { return type; }
    public BigDecimal getAmount() { return amount; }
    public UUID getPaymentId() { return paymentId; }
    public String getReference() { return reference; }
    public String getNote() { return note; }
    public Instant getCreatedAt() { return createdAt; }
}
