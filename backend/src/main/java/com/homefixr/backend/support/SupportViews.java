package com.homefixr.backend.support;

import com.homefixr.backend.support.SupportTypes.KbTopic;
import com.homefixr.backend.support.SupportTypes.TicketCategory;
import com.homefixr.backend.support.SupportTypes.TicketSource;
import com.homefixr.backend.support.SupportTypes.TicketStatus;
import io.swagger.v3.oas.annotations.media.Schema;
import java.time.Instant;
import java.util.UUID;

/** API shapes of the support module. Names end in View/Summary/Response so OpenAPI marks fields required. */
public final class SupportViews {

    private SupportViews() {}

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
            @Schema(types = {"string", "null"}) Instant resolvedAt) {}

    public record KbArticleView(long id, KbTopic topic, String question, String answer, boolean active,
                                Instant updatedAt) {}
}
