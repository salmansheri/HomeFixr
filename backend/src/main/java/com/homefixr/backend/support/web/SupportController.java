package com.homefixr.backend.support.web;

import com.homefixr.backend.support.ChatbotService;
import com.homefixr.backend.support.SupportService;
import com.homefixr.backend.support.SupportTypes.TicketCategory;
import com.homefixr.backend.support.SupportViews.ChatReplyResponse;
import com.homefixr.backend.support.SupportViews.ConversationView;
import com.homefixr.backend.support.SupportViews.FaqView;
import com.homefixr.backend.support.SupportViews.TicketSummary;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.util.List;
import java.util.UUID;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@Tag(name = "Support")
@RestController
@RequestMapping("/api/v1/support")
public class SupportController {

    record ChatRequest(UUID conversationId, @NotBlank @Size(max = 500) String message) {}

    record EscalateRequest(@NotNull UUID conversationId) {}

    record FeedbackRequest(boolean helpful) {}

    record ReportRequest(@NotNull TicketCategory category, UUID bookingId, @Size(max = 1000) String description,
                         boolean sos) {}

    private final ChatbotService chatbot;
    private final SupportService support;

    SupportController(ChatbotService chatbot, SupportService support) {
        this.chatbot = chatbot;
        this.support = support;
    }

    @Operation(summary = "FAQs", description = "Public. The knowledge base, for the support screen and for when the assistant is down.")
    @GetMapping("/faqs")
    public List<FaqView> faqs() {
        return support.faqs();
    }

    @Operation(summary = "My recent chat", description = "The conversation from the last 24 hours, or an empty one (id null).")
    @GetMapping("/chat")
    public ConversationView chat(@AuthenticationPrincipal UUID userId) {
        return chatbot.current(userId);
    }

    @Operation(summary = "Ask the assistant",
            description = "Omit conversationId to start a conversation. Replies in Tamil when the message is in Tamil. "
                    + "ticket is set when the chat was handed to the team. 503 AI_UNAVAILABLE: show the FAQs instead. "
                    + "429 RATE_LIMITED past 30 messages an hour.")
    @PostMapping("/chat")
    public ChatReplyResponse send(@AuthenticationPrincipal UUID userId, @Valid @RequestBody ChatRequest req) {
        return chatbot.send(userId, req.conversationId(), req.message());
    }

    @Operation(summary = "Talk to a person", description = "Hands the conversation to the HomeFixr team as a support ticket.")
    @PostMapping("/chat/escalate")
    public ChatReplyResponse escalate(@AuthenticationPrincipal UUID userId, @Valid @RequestBody EscalateRequest req) {
        return chatbot.escalate(userId, req.conversationId());
    }

    @Operation(summary = "Rate a reply", description = "Helpful or not, on one of the assistant's replies. Can be changed.")
    @PutMapping("/chat/messages/{id}/feedback")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void feedback(@AuthenticationPrincipal UUID userId, @PathVariable long id, @RequestBody FeedbackRequest req) {
        chatbot.feedback(userId, id, req.helpful());
    }

    @Operation(summary = "Report a problem or press SOS",
            description = "bookingId, if given, must be one of the caller's bookings or jobs. sos: true files a safety ticket marked SOS; description may then be empty.")
    @PostMapping("/tickets")
    @ResponseStatus(HttpStatus.CREATED)
    public TicketSummary report(@AuthenticationPrincipal UUID userId, @Valid @RequestBody ReportRequest req) {
        return support.report(userId, req.category(), req.bookingId(), req.description(), req.sos());
    }

    @Operation(summary = "My support tickets", description = "Newest first, with the team's resolution once resolved.")
    @GetMapping("/tickets")
    public List<TicketSummary> tickets(@AuthenticationPrincipal UUID userId) {
        return support.myTickets(userId);
    }

    @GetMapping("/tickets/{id}")
    public TicketSummary ticket(@AuthenticationPrincipal UUID userId, @PathVariable UUID id) {
        return support.myTicket(userId, id);
    }
}
