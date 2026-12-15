package com.homefixr.backend.support.internal;

import java.time.Instant;
import java.util.List;
import java.util.UUID;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface ChatMessageRepository extends JpaRepository<ChatMessage, Long> {

    List<ChatMessage> findByConversationIdOrderByIdAsc(UUID conversationId);

    /** Newest first; callers reverse it. */
    List<ChatMessage> findByConversationIdOrderByIdDesc(UUID conversationId, Pageable page);

    /**
     * Bot replies since {@code since}: count, answered, helpful, not helpful, cached, average model
     * latency (ms, null if none), model tokens. One row.
     */
    @Query(value = """
            SELECT count(*),
                   count(*) FILTER (WHERE answered),
                   count(*) FILTER (WHERE feedback = 1),
                   count(*) FILTER (WHERE feedback = -1),
                   count(*) FILTER (WHERE source = 'CACHE'),
                   CAST(avg(latency_ms) FILTER (WHERE source = 'MODEL') AS INTEGER),
                   coalesce(sum(coalesce(prompt_tokens, 0) + coalesce(output_tokens, 0)), 0)
            FROM chat_messages WHERE role = 'BOT' AND created_at >= :since
            """, nativeQuery = true)
    List<Object[]> botStats(@Param("since") Instant since);
}
