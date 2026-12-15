package com.homefixr.backend.payments.internal;

import com.homefixr.backend.payments.PaymentMethod;
import com.homefixr.backend.payments.PaymentStatus;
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
import org.hibernate.annotations.Generated;
import org.hibernate.annotations.UpdateTimestamp;

/** A booking's payment. Callers lock the row (PaymentRepository) before changing it. */
@Entity
@Table(name = "payments")
public class Payment {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @Generated
    @Column(name = "receipt_no", insertable = false, updatable = false)
    private Long receiptNo;

    @Column(name = "booking_id", nullable = false, updatable = false)
    private UUID bookingId;

    @Column(name = "customer_id", nullable = false, updatable = false)
    private UUID customerId;

    @Column(name = "worker_id", nullable = false, updatable = false)
    private UUID workerId;

    @Column(nullable = false, updatable = false, precision = 10, scale = 2)
    private BigDecimal amount;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 10)
    private PaymentMethod method;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private PaymentStatus status = PaymentStatus.DUE;

    @Column(name = "commission_percent", precision = 5, scale = 2)
    private BigDecimal commissionPercent;

    @Column(name = "commission_amount", precision = 10, scale = 2)
    private BigDecimal commissionAmount;

    @Column(name = "refunded_amount", nullable = false, precision = 10, scale = 2)
    private BigDecimal refundedAmount = BigDecimal.ZERO;

    @Column(name = "gateway_link_id", length = 40)
    private String gatewayLinkId;

    @Column(name = "gateway_link_url", length = 300)
    private String gatewayLinkUrl;

    @Column(name = "gateway_payment_id", length = 40)
    private String gatewayPaymentId;

    @Column(name = "paid_at")
    private Instant paidAt;

    @CreationTimestamp
    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt;

    @UpdateTimestamp
    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt;

    protected Payment() {}

    public Payment(UUID bookingId, UUID customerId, UUID workerId, BigDecimal amount, PaymentMethod method) {
        this.bookingId = bookingId;
        this.customerId = customerId;
        this.workerId = workerId;
        this.amount = amount;
        this.method = method;
    }

    public void attachLink(String linkId, String url) {
        this.gatewayLinkId = linkId;
        this.gatewayLinkUrl = url;
    }

    public void markPaid(PaymentMethod method, String gatewayPaymentId, BigDecimal commissionPercent,
                         BigDecimal commissionAmount) {
        this.method = method;
        this.gatewayPaymentId = gatewayPaymentId;
        this.commissionPercent = commissionPercent;
        this.commissionAmount = commissionAmount;
        this.status = PaymentStatus.PAID;
        this.paidAt = Instant.now();
    }

    public void addRefund(BigDecimal refund) {
        refundedAmount = refundedAmount.add(refund);
        status = refundedAmount.compareTo(amount) >= 0 ? PaymentStatus.REFUNDED : PaymentStatus.PARTIALLY_REFUNDED;
    }

    public boolean isPaid() {
        return status != PaymentStatus.DUE;
    }

    public BigDecimal refundable() {
        return isPaid() ? amount.subtract(refundedAmount) : BigDecimal.ZERO;
    }

    public UUID getId() { return id; }
    public Long getReceiptNo() { return receiptNo; }
    public UUID getBookingId() { return bookingId; }
    public UUID getCustomerId() { return customerId; }
    public UUID getWorkerId() { return workerId; }
    public BigDecimal getAmount() { return amount; }
    public PaymentMethod getMethod() { return method; }
    public PaymentStatus getStatus() { return status; }
    public BigDecimal getCommissionPercent() { return commissionPercent; }
    public BigDecimal getCommissionAmount() { return commissionAmount; }
    public BigDecimal getRefundedAmount() { return refundedAmount; }
    public String getGatewayLinkId() { return gatewayLinkId; }
    public String getGatewayLinkUrl() { return gatewayLinkUrl; }
    public String getGatewayPaymentId() { return gatewayPaymentId; }
    public Instant getPaidAt() { return paidAt; }
    public Instant getCreatedAt() { return createdAt; }
}
