package com.homefixr.backend.payments.internal;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.math.BigDecimal;
import java.time.Instant;
import java.util.UUID;

/** The single row of admin-editable platform settings (id 1). */
@Entity
@Table(name = "platform_settings")
public class PlatformSettings {

    public static final short ID = 1;

    @Id
    private Short id;

    @Column(name = "commission_percent", nullable = false, precision = 5, scale = 2)
    private BigDecimal commissionPercent;

    @Column(name = "updated_by")
    private UUID updatedBy;

    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt;

    protected PlatformSettings() {}

    public void setCommission(BigDecimal percent, UUID adminId) {
        this.commissionPercent = percent;
        this.updatedBy = adminId;
        this.updatedAt = Instant.now();
    }

    public BigDecimal getCommissionPercent() { return commissionPercent; }
    public UUID getUpdatedBy() { return updatedBy; }
    public Instant getUpdatedAt() { return updatedAt; }
}
