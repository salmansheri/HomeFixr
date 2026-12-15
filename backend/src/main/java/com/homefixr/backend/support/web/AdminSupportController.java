package com.homefixr.backend.support.web;

import com.homefixr.backend.common.web.PageResponse;
import com.homefixr.backend.support.SupportService;
import com.homefixr.backend.support.SupportTypes.KbTopic;
import com.homefixr.backend.support.SupportTypes.TicketStatus;
import com.homefixr.backend.support.SupportViews.AdminTicketSummary;
import com.homefixr.backend.support.SupportViews.AdminTicketView;
import com.homefixr.backend.support.SupportViews.KbArticleView;
import com.homefixr.backend.support.SupportViews.SupportMetricsView;
import com.homefixr.backend.support.SupportViews.UnansweredQuestionSummary;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.util.List;
import java.util.Set;
import java.util.UUID;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@Tag(name = "Admin support")
@Validated
@RestController
@RequestMapping("/api/v1/admin/support")
public class AdminSupportController {

    record ResolveRequest(@NotBlank @Size(min = 5, max = 2000) String resolution) {}

    record ArticleRequest(@NotNull KbTopic topic, @NotBlank @Size(max = 200) String question,
                          @NotBlank @Size(max = 2000) String answer, @Size(max = 500) String keywords, boolean active) {}

    private final SupportService support;

    AdminSupportController(SupportService support) {
        this.support = support;
    }

    @Operation(summary = "Support inbox", description = "Tickets by status (repeat status; none means all), newest first.")
    @GetMapping("/tickets")
    public PageResponse<AdminTicketSummary> tickets(@RequestParam(required = false) Set<TicketStatus> status,
                                                    @RequestParam(defaultValue = "0") @Min(0) int page,
                                                    @RequestParam(defaultValue = "20") @Min(1) @Max(100) int size) {
        return support.adminTickets(status == null ? Set.of() : status, page, size);
    }

    @Operation(summary = "A ticket", description = "With the chatbot transcript when the bot handed it off.")
    @GetMapping("/tickets/{id}")
    public AdminTicketView ticket(@PathVariable UUID id) {
        return support.adminTicket(id);
    }

    @PostMapping("/tickets/{id}/assign")
    public AdminTicketView assign(@AuthenticationPrincipal UUID adminId, @PathVariable UUID id) {
        return support.assignToMe(adminId, id);
    }

    @Operation(summary = "Resolve a ticket", description = "The resolution is shown to the user in their tickets.")
    @PostMapping("/tickets/{id}/resolve")
    public AdminTicketView resolve(@AuthenticationPrincipal UUID adminId, @PathVariable UUID id,
                                   @Valid @RequestBody ResolveRequest req) {
        return support.resolve(adminId, id, req.resolution());
    }

    @Operation(summary = "Knowledge base", description = "All articles, inactive ones included. The chatbot uses active ones only.")
    @GetMapping("/kb")
    public List<KbArticleView> articles() {
        return support.kbArticles();
    }

    @PostMapping("/kb")
    @ResponseStatus(HttpStatus.CREATED)
    public KbArticleView create(@AuthenticationPrincipal UUID adminId, @Valid @RequestBody ArticleRequest req) {
        return support.createArticle(adminId, req.topic(), req.question(), req.answer(), req.keywords(), req.active());
    }

    @PutMapping("/kb/{id}")
    public KbArticleView update(@AuthenticationPrincipal UUID adminId, @PathVariable long id,
                                @Valid @RequestBody ArticleRequest req) {
        return support.updateArticle(adminId, id, req.topic(), req.question(), req.answer(), req.keywords(), req.active());
    }

    @Operation(summary = "Questions the assistant couldn't answer", description = "Open ones, newest first.")
    @GetMapping("/unanswered")
    public PageResponse<UnansweredQuestionSummary> unanswered(@RequestParam(defaultValue = "0") @Min(0) int page,
                                                              @RequestParam(defaultValue = "20") @Min(1) @Max(100) int size) {
        return support.unansweredQuestions(page, size);
    }

    @PostMapping("/unanswered/{id}/handled")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void handled(@PathVariable long id) {
        support.markHandled(id);
    }

    @Operation(summary = "Chatbot numbers", description = "Over the last `days` days (default 30).")
    @GetMapping("/metrics")
    public SupportMetricsView metrics(@RequestParam(defaultValue = "30") @Min(1) @Max(365) int days) {
        return support.metrics(days);
    }
}
