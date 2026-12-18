package com.homefixr.backend.support.web;

import com.homefixr.backend.support.SupportService;
import com.homefixr.backend.support.SupportTypes.TicketCategory;
import com.homefixr.backend.support.SupportViews.FaqView;
import com.homefixr.backend.support.SupportViews.TicketSummary;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.util.List;
import java.util.UUID;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@Tag(name = "Support")
@RestController
@RequestMapping("/api/v1/support")
public class SupportController {

    record ReportRequest(@NotNull TicketCategory category, UUID bookingId, @Size(max = 1000) String description,
                         boolean sos) {}

    private final SupportService support;

    SupportController(SupportService support) {
        this.support = support;
    }

    @Operation(summary = "FAQs", description = "Public. The knowledge base, for the support screen.")
    @GetMapping("/faqs")
    public List<FaqView> faqs() {
        return support.faqs();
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
