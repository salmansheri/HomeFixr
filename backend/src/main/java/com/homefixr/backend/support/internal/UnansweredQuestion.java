package com.homefixr.backend.support.internal;

import com.homefixr.backend.support.SupportViews.UnansweredQuestionSummary;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "unanswered_questions")
public class UnansweredQuestion {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "conversation_id", nullable = false, updatable = false)
    private UUID conversationId;

    @Column(nullable = false, length = 2000, updatable = false)
    private String question;

    @Column(nullable = false, length = 2, updatable = false)
    private String language;

    @Column(nullable = false)
    private boolean handled;

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt;

    protected UnansweredQuestion() {}

    public UnansweredQuestion(UUID conversationId, String question, String language) {
        this.conversationId = conversationId;
        this.question = question;
        this.language = language;
        this.createdAt = Instant.now();
    }

    public void markHandled() { handled = true; }

    public UnansweredQuestionSummary toSummary() {
        return new UnansweredQuestionSummary(id, conversationId, question, language, createdAt);
    }
}
