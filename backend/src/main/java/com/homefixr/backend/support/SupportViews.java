package com.homefixr.backend.support;

import com.homefixr.backend.support.SupportTypes.ChatRole;
import com.homefixr.backend.support.SupportTypes.KbTopic;
import com.homefixr.backend.support.SupportTypes.TicketCategory;
import com.homefixr.backend.support.SupportTypes.TicketSource;
import com.homefixr.backend.support.SupportTypes.TicketStatus;
import io.swagger.v3.oas.annotations.media.Schema;
import java.time.Instant;
import java.util.List;
import java.util.UUID;

/** API shapes of the support module. Names end in View/Summary/Response so OpenAPI marks fields required. */
public final class SupportViews {

    private SupportViews() {}

    public record ChatMessageView(
            long id,
            ChatRole role,
            String content,
            Instant createdAt,
            @Schema(types = {"integer", "null"}, description = "Bot replies: 1 helpful, -1 not helpful") Integer feedback) {}

    public record ConversationView(
            @Schema(types = {"string", "null"}, description = "Null when there is no recent conversation") UUID id,
            List<ChatMessageView> messages,
            @Schema(description = "Quick replies to offer") List<String> suggestions) {}

    public record ChatReplyResponse(
            UUID conversationId,
            ChatMessageView reply,
            @Schema(nullable = true, description = "Set when the bot handed the chat to the HomeFixr team") TicketSummary ticket,
            List<String> suggestions) {}

    public record TicketSummary(
            UUID id,
            long number,
            TicketCategory category,
            TicketSource source,
            TicketStatus status,
            String description,
            @Schema(types = {"string", "null"}) UUID bookingId,
            @Schema(types = {"string", "null"}, description = "What the team did, once resolved") String resolution,
            Instant createdAt,
            @Schema(types = {"string", "null"}) Instant resolvedAt) {}

    public record FaqView(long id, KbTopic topic, String question, String answer) {}

    public record AdminTicketSummary(
            UUID id,
            long number,
            TicketCategory category,
            TicketSource source,
            TicketStatus status,
            @Schema(types = {"string", "null"}) String userName,
            String userPhone,
            @Schema(types = {"string", "null"}) String assigneeName,
            String description,
            Instant createdAt) {}

    public record AdminTicketView(
            UUID id,
            long number,
            TicketCategory category,
            TicketSource source,
            TicketStatus status,
            UUID userId,
            @Schema(types = {"string", "null"}) String userName,
            String userPhone,
            @Schema(types = {"string", "null"}) UUID assigneeId,
            @Schema(types = {"string", "null"}) String assigneeName,
            @Schema(types = {"string", "null"}) UUID bookingId,
            String description,
            @Schema(types = {"string", "null"}) String resolution,
            Instant createdAt,
            @Schema(types = {"string", "null"}) Instant resolvedAt,
            @Schema(description = "The chat that led here, if the bot handed it off") List<ChatMessageView> transcript) {}

    public record KbArticleView(long id, KbTopic topic, String question, String answer, String keywords, boolean active,
                                Instant updatedAt) {}

    public record UnansweredQuestionSummary(long id, UUID conversationId, String question, String language, Instant createdAt) {}

    public record SupportMetricsView(
            int days,
            long conversations,
            long botReplies,
            long answered,
            long escalations,
            long helpful,
            long notHelpful,
            long cachedReplies,
            @Schema(types = {"integer", "null"}) Integer avgModelLatencyMs,
            long modelTokens,
            long openTickets) {}
}
