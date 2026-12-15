package com.homefixr.backend.support.internal;

import com.homefixr.backend.support.SupportTypes.ChatRole;
import com.homefixr.backend.support.SupportViews.ChatMessageView;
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

@Entity
@Table(name = "chat_messages")
public class ChatMessage {

    /** How a bot reply was made: by the model, from the answer cache, or from a fixed template. */
    public enum Source { MODEL, CACHE, TEMPLATE }

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "conversation_id", nullable = false, updatable = false)
    private UUID conversationId;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 4, updatable = false)
    private ChatRole role;

    @Column(nullable = false, length = 2000, updatable = false)
    private String content;

    @Column(length = 20, updatable = false)
    private String intent;

    @Column(updatable = false)
    private Boolean answered;

    @Enumerated(EnumType.STRING)
    @Column(length = 10, updatable = false)
    private Source source;

    private Short feedback;

    @Column(name = "latency_ms", updatable = false)
    private Integer latencyMs;

    @Column(name = "prompt_tokens", updatable = false)
    private Integer promptTokens;

    @Column(name = "output_tokens", updatable = false)
    private Integer outputTokens;

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt;

    protected ChatMessage() {}

    public static ChatMessage user(UUID conversationId, String content) {
        ChatMessage m = new ChatMessage();
        m.conversationId = conversationId;
        m.role = ChatRole.USER;
        m.content = content;
        m.createdAt = Instant.now();
        return m;
    }

    public static ChatMessage bot(UUID conversationId, String content, String intent, boolean answered, Source source,
                                  Integer latencyMs, Integer promptTokens, Integer outputTokens) {
        ChatMessage m = new ChatMessage();
        m.conversationId = conversationId;
        m.role = ChatRole.BOT;
        m.content = content.length() > 2000 ? content.substring(0, 2000) : content;
        m.intent = intent;
        m.answered = answered;
        m.source = source;
        m.latencyMs = latencyMs;
        m.promptTokens = promptTokens;
        m.outputTokens = outputTokens;
        m.createdAt = Instant.now();
        return m;
    }

    public void setFeedback(boolean helpful) { this.feedback = (short) (helpful ? 1 : -1); }

    public ChatMessageView toView() {
        return new ChatMessageView(id, role, content, createdAt, feedback == null ? null : feedback.intValue());
    }

    public Long getId() { return id; }
    public UUID getConversationId() { return conversationId; }
    public ChatRole getRole() { return role; }
    public String getContent() { return content; }
}
