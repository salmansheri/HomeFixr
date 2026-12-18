package com.homefixr.backend.support;

import com.homefixr.backend.bookings.BookingService;
import com.homefixr.backend.common.error.ApiException;
import com.homefixr.backend.common.error.ErrorCode;
import com.homefixr.backend.common.error.NotFoundException;
import com.homefixr.backend.common.web.PageResponse;
import com.homefixr.backend.notifications.PushService;
import com.homefixr.backend.support.SupportTypes.KbTopic;
import com.homefixr.backend.support.SupportTypes.TicketCategory;
import com.homefixr.backend.support.SupportTypes.TicketSource;
import com.homefixr.backend.support.SupportTypes.TicketStatus;
import com.homefixr.backend.support.SupportViews.AdminTicketSummary;
import com.homefixr.backend.support.SupportViews.AdminTicketView;
import com.homefixr.backend.support.SupportViews.FaqView;
import com.homefixr.backend.support.SupportViews.KbArticleView;
import com.homefixr.backend.support.SupportViews.TicketSummary;
import com.homefixr.backend.support.internal.KbArticle;
import com.homefixr.backend.support.internal.KbArticleRepository;
import com.homefixr.backend.support.internal.SupportTicket;
import com.homefixr.backend.support.internal.SupportTicketRepository;
import com.homefixr.backend.users.UserAccount;
import com.homefixr.backend.users.UserService;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.Set;
import java.util.UUID;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.support.TransactionSynchronization;
import org.springframework.transaction.support.TransactionSynchronizationManager;

/** Support tickets (reports, SOS), the knowledge base (FAQs), and the admin support inbox. */
@Service
public class SupportService {

    private static final Logger log = LoggerFactory.getLogger(SupportService.class);

    private final SupportTicketRepository tickets;
    private final KbArticleRepository articles;
    private final BookingService bookings;
    private final UserService users;
    private final PushService push;

    SupportService(SupportTicketRepository tickets, KbArticleRepository articles, BookingService bookings,
                   UserService users, PushService push) {
        this.tickets = tickets;
        this.articles = articles;
        this.bookings = bookings;
        this.users = users;
        this.push = push;
    }

    // --- Users ---

    @Transactional(readOnly = true)
    public List<FaqView> faqs() {
        return articles.findByActiveTrueOrderByTopicAscIdAsc().stream()
                .map(a -> new FaqView(a.getId(), a.getTopic(), a.getQuestion(), a.getAnswer()))
                .toList();
    }

    /** "Report a problem" and the SOS button. A booking, if given, must be the caller's. */
    @Transactional
    public TicketSummary report(UUID userId, TicketCategory category, UUID bookingId, String description, boolean sos) {
        if (bookingId != null) {
            bookings.get(userId, bookingId); // 404 unless the caller is its customer or worker
        }
        String text = description == null ? "" : description.strip();
        if (text.isEmpty() && !sos) {
            throw new ApiException(ErrorCode.BAD_REQUEST, "Describe the problem.");
        }
        SupportTicket t = tickets.saveAndFlush(new SupportTicket(userId, bookingId,
                sos ? TicketCategory.SAFETY : category, sos ? TicketSource.SOS : TicketSource.REPORT,
                text.isEmpty() ? "SOS pressed in the app" : text));
        if (sos) {
            log.warn("SOS from user {} (booking {}), ticket {}", userId, bookingId, t.getId());
        }
        return t.toSummary();
    }

    @Transactional(readOnly = true)
    public List<TicketSummary> myTickets(UUID userId) {
        return tickets.findByUserIdOrderByCreatedAtDesc(userId, PageRequest.of(0, 50)).stream()
                .map(SupportTicket::toSummary).toList();
    }

    @Transactional(readOnly = true)
    public TicketSummary myTicket(UUID userId, UUID ticketId) {
        return tickets.findById(ticketId).filter(t -> t.getUserId().equals(userId))
                .orElseThrow(() -> new NotFoundException("Ticket", ticketId)).toSummary();
    }

    // --- Admin inbox ---

    @Transactional(readOnly = true)
    public PageResponse<AdminTicketSummary> adminTickets(Set<TicketStatus> statuses, int page, int size) {
        PageRequest p = PageRequest.of(page, size);
        var result = statuses.isEmpty()
                ? tickets.findAllByOrderByCreatedAtDesc(p)
                : tickets.findByStatusInOrderByCreatedAtDesc(statuses, p);
        return PageResponse.of(result, t -> {
            Optional<UserAccount> user = users.find(t.getUserId());
            return new AdminTicketSummary(t.getId(), t.getNumber(), t.getCategory(), t.getSource(), t.getStatus(),
                    user.map(UserAccount::fullName).orElse(null), user.map(UserAccount::phone).orElse(""),
                    nameOf(t.getAssigneeId()), t.getDescription(), t.getCreatedAt());
        });
    }

    @Transactional(readOnly = true)
    public AdminTicketView adminTicket(UUID ticketId) {
        return toAdminView(find(ticketId));
    }

    @Transactional
    public AdminTicketView assignToMe(UUID adminId, UUID ticketId) {
        SupportTicket t = find(ticketId);
        if (t.getStatus() == TicketStatus.RESOLVED) {
            throw new ApiException(ErrorCode.INVALID_STATE, "This ticket is already resolved.");
        }
        t.assign(adminId);
        return toAdminView(t);
    }

    @Transactional
    public AdminTicketView resolve(UUID adminId, UUID ticketId, String resolution) {
        SupportTicket t = find(ticketId);
        if (t.getStatus() == TicketStatus.RESOLVED) {
            throw new ApiException(ErrorCode.INVALID_STATE, "This ticket is already resolved.");
        }
        t.resolve(adminId, resolution.strip());
        UUID userId = t.getUserId();
        long number = t.getNumber();
        // After commit, so a rolled-back resolve never notifies.
        TransactionSynchronizationManager.registerSynchronization(new TransactionSynchronization() {
            @Override
            public void afterCommit() {
                push.send(List.of(userId), "Your request #" + number + " is resolved",
                        "See what the HomeFixr team did on the Help page.", Map.of("url", "/support"));
            }
        });
        return toAdminView(t);
    }

    // --- Knowledge base ---

    @Transactional(readOnly = true)
    public List<KbArticleView> kbArticles() {
        return articles.findAllByOrderByTopicAscIdAsc().stream().map(SupportService::toView).toList();
    }

    @Transactional
    public KbArticleView createArticle(UUID adminId, KbTopic topic, String question, String answer, boolean active) {
        KbArticle a = articles.save(new KbArticle(topic, question.strip(), answer.strip(), active, adminId));
        return toView(a);
    }

    @Transactional
    public KbArticleView updateArticle(UUID adminId, long id, KbTopic topic, String question, String answer,
                                       boolean active) {
        KbArticle a = articles.findById(id).orElseThrow(() -> new NotFoundException("Article", id));
        a.update(topic, question.strip(), answer.strip(), active, adminId);
        return toView(a);
    }

    // --- Helpers ---

    private SupportTicket find(UUID ticketId) {
        return tickets.findById(ticketId).orElseThrow(() -> new NotFoundException("Ticket", ticketId));
    }

    private AdminTicketView toAdminView(SupportTicket t) {
        Optional<UserAccount> user = users.find(t.getUserId());
        return new AdminTicketView(t.getId(), t.getNumber(), t.getCategory(), t.getSource(), t.getStatus(), t.getUserId(),
                user.map(UserAccount::fullName).orElse(null), user.map(UserAccount::phone).orElse(""),
                t.getAssigneeId(), nameOf(t.getAssigneeId()), t.getBookingId(), t.getDescription(), t.getResolution(),
                t.getCreatedAt(), t.getResolvedAt());
    }

    private String nameOf(UUID userId) {
        return userId == null ? null : users.find(userId).map(u -> u.fullName() != null ? u.fullName() : u.phone()).orElse(null);
    }

    private static KbArticleView toView(KbArticle a) {
        return new KbArticleView(a.getId(), a.getTopic(), a.getQuestion(), a.getAnswer(), a.isActive(),
                a.getUpdatedAt());
    }
}
