package com.homefixr.backend.support.internal;

import com.homefixr.backend.support.SupportTypes.TicketCategory;
import com.homefixr.backend.support.SupportTypes.TicketSource;
import com.homefixr.backend.support.SupportTypes.TicketStatus;
import com.homefixr.backend.support.SupportViews.TicketSummary;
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
import org.hibernate.annotations.Generated;

@Entity
@Table(name = "support_tickets")
public class SupportTicket {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @Generated
    @Column(insertable = false, updatable = false)
    private Long number;

    @Column(name = "user_id", nullable = false, updatable = false)
    private UUID userId;

    @Column(name = "booking_id", updatable = false)
    private UUID bookingId;

    @Column(name = "conversation_id", updatable = false)
    private UUID conversationId;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 10, updatable = false)
    private TicketCategory category;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 10, updatable = false)
    private TicketSource source;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 10)
    private TicketStatus status;

    @Column(nullable = false, length = 2000, updatable = false)
    private String description;

    @Column(name = "assignee_id")
    private UUID assigneeId;

    @Column(length = 2000)
    private String resolution;

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt;

    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt;

    @Column(name = "resolved_at")
    private Instant resolvedAt;

    protected SupportTicket() {}

    public SupportTicket(UUID userId, UUID bookingId, UUID conversationId, TicketCategory category, TicketSource source,
                         String description) {
        this.userId = userId;
        this.bookingId = bookingId;
        this.conversationId = conversationId;
        this.category = category;
        this.source = source;
        this.status = TicketStatus.OPEN;
        this.description = description.length() > 2000 ? description.substring(0, 2000) : description;
        this.createdAt = Instant.now();
        this.updatedAt = createdAt;
    }

    public void assign(UUID adminId) {
        assigneeId = adminId;
        if (status == TicketStatus.OPEN) {
            status = TicketStatus.ASSIGNED;
        }
        updatedAt = Instant.now();
    }

    public void resolve(UUID adminId, String resolution) {
        if (assigneeId == null) {
            assigneeId = adminId;
        }
        this.status = TicketStatus.RESOLVED;
        this.resolution = resolution;
        this.updatedAt = Instant.now();
        this.resolvedAt = updatedAt;
    }

    public TicketSummary toSummary() {
        return new TicketSummary(id, number == null ? 0 : number, category, source, status, description, bookingId,
                resolution, createdAt, resolvedAt);
    }

    public UUID getId() { return id; }
    public Long getNumber() { return number; }
    public UUID getUserId() { return userId; }
    public UUID getBookingId() { return bookingId; }
    public UUID getConversationId() { return conversationId; }
    public TicketCategory getCategory() { return category; }
    public TicketSource getSource() { return source; }
    public TicketStatus getStatus() { return status; }
    public String getDescription() { return description; }
    public UUID getAssigneeId() { return assigneeId; }
    public String getResolution() { return resolution; }
    public Instant getCreatedAt() { return createdAt; }
    public Instant getResolvedAt() { return resolvedAt; }
}
