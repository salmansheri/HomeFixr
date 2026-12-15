package com.homefixr.backend.support.internal;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "chat_conversations")
public class Conversation {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @Column(name = "user_id", nullable = false, updatable = false)
    private UUID userId;

    @Column(name = "unanswered_streak", nullable = false)
    private short unansweredStreak;

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt;

    @Column(name = "last_message_at", nullable = false)
    private Instant lastMessageAt;

    protected Conversation() {}

    public Conversation(UUID userId) {
        this.userId = userId;
        this.createdAt = Instant.now();
        this.lastMessageAt = createdAt;
    }

    /** Records a bot reply; returns the number of unanswered replies in a row. */
    public int replied(boolean answered) {
        unansweredStreak = answered ? 0 : (short) (unansweredStreak + 1);
        lastMessageAt = Instant.now();
        return unansweredStreak;
    }

    public void resetStreak() { unansweredStreak = 0; }

    public UUID getId() { return id; }
    public UUID getUserId() { return userId; }
    public Instant getLastMessageAt() { return lastMessageAt; }
}
