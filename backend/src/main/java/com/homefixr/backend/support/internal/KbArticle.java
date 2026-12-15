package com.homefixr.backend.support.internal;

import com.homefixr.backend.support.SupportTypes.KbTopic;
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

/** A knowledge-base entry: the only facts the chatbot may state, besides the user's own data. */
@Entity
@Table(name = "kb_articles")
public class KbArticle {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private KbTopic topic;

    @Column(nullable = false, length = 200)
    private String question;

    @Column(nullable = false, length = 2000)
    private String answer;

    @Column(nullable = false, length = 500)
    private String keywords;

    @Column(nullable = false)
    private boolean active;

    @Column(name = "updated_by")
    private UUID updatedBy;

    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt;

    protected KbArticle() {}

    public KbArticle(KbTopic topic, String question, String answer, String keywords, boolean active, UUID by) {
        update(topic, question, answer, keywords, active, by);
    }

    public void update(KbTopic topic, String question, String answer, String keywords, boolean active, UUID by) {
        this.topic = topic;
        this.question = question;
        this.answer = answer;
        this.keywords = keywords == null ? "" : keywords;
        this.active = active;
        this.updatedBy = by;
        this.updatedAt = Instant.now();
    }

    public Long getId() { return id; }
    public KbTopic getTopic() { return topic; }
    public String getQuestion() { return question; }
    public String getAnswer() { return answer; }
    public String getKeywords() { return keywords; }
    public boolean isActive() { return active; }
    public Instant getUpdatedAt() { return updatedAt; }
}
