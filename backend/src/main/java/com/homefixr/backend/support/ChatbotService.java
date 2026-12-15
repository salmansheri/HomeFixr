package com.homefixr.backend.support;

import com.homefixr.backend.bookings.BookingService;
import com.homefixr.backend.bookings.BookingStatus;
import com.homefixr.backend.bookings.BookingSummary;
import com.homefixr.backend.common.error.ApiException;
import com.homefixr.backend.common.error.ErrorCode;
import com.homefixr.backend.common.error.NotFoundException;
import com.homefixr.backend.payments.PaymentService;
import com.homefixr.backend.payments.PaymentView;
import com.homefixr.backend.support.SupportTypes.ChatRole;
import com.homefixr.backend.support.SupportTypes.TicketCategory;
import com.homefixr.backend.support.SupportViews.ChatMessageView;
import com.homefixr.backend.support.SupportViews.ChatReplyResponse;
import com.homefixr.backend.support.SupportViews.ConversationView;
import com.homefixr.backend.support.internal.AiProperties;
import com.homefixr.backend.support.internal.ChatMessage;
import com.homefixr.backend.support.internal.ChatMessage.Source;
import com.homefixr.backend.support.internal.ChatMessageRepository;
import com.homefixr.backend.support.internal.ChatModel;
import com.homefixr.backend.support.internal.ChatModel.ModelUnavailableException;
import com.homefixr.backend.support.internal.Conversation;
import com.homefixr.backend.support.internal.ConversationRepository;
import com.homefixr.backend.support.internal.Intent;
import com.homefixr.backend.support.internal.KbArticle;
import com.homefixr.backend.support.internal.KbArticleRepository;
import com.homefixr.backend.support.internal.KnowledgeSearch;
import com.homefixr.backend.support.internal.SupportTicket;
import com.homefixr.backend.support.internal.UnansweredQuestion;
import com.homefixr.backend.support.internal.UnansweredQuestionRepository;
import com.homefixr.backend.users.Role;
import com.homefixr.backend.users.UserAccount;
import com.homefixr.backend.users.UserService;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.time.Duration;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.HexFormat;
import java.util.List;
import java.util.Locale;
import java.util.TreeSet;
import java.util.UUID;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.redis.core.StringRedisTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * The support chatbot. Built for a very small model (qwen2.5:1.5b on a CPU): keyword rules decide
 * the topic and the hand-offs, the backend looks up the knowledge base and the user's own bookings
 * and payments, and the model only phrases an answer from those facts. It says UNKNOWN when they
 * don't cover the question; two of those in a row hand the chat to the team. Read-only: the bot
 * never changes a booking or payment.
 */
@Service
public class ChatbotService {

    private static final Logger log = LoggerFactory.getLogger(ChatbotService.class);
    private static final ZoneId IST = ZoneId.of("Asia/Kolkata");
    private static final DateTimeFormatter WHEN = DateTimeFormatter.ofPattern("d MMM, h:mm a", Locale.ENGLISH).withZone(IST);
    private static final Duration RECENT = Duration.ofHours(24);
    private static final int HISTORY = 6;

    private final ConversationRepository conversations;
    private final ChatMessageRepository messages;
    private final KbArticleRepository articles;
    private final UnansweredQuestionRepository unanswered;
    private final SupportService support;
    private final BookingService bookings;
    private final PaymentService payments;
    private final UserService users;
    private final ChatModel model;
    private final AiProperties props;
    private final StringRedisTemplate redis;

    ChatbotService(ConversationRepository conversations, ChatMessageRepository messages, KbArticleRepository articles,
                   UnansweredQuestionRepository unanswered, SupportService support, BookingService bookings,
                   PaymentService payments, UserService users, ChatModel model, AiProperties props,
                   StringRedisTemplate redis) {
        this.conversations = conversations;
        this.messages = messages;
        this.articles = articles;
        this.unanswered = unanswered;
        this.support = support;
        this.bookings = bookings;
        this.payments = payments;
        this.users = users;
        this.model = model;
        this.props = props;
        this.redis = redis;
    }

    /** The user's conversation from the last 24 hours, or an empty one. */
    @Transactional(readOnly = true)
    public ConversationView current(UUID userId) {
        return conversations.findFirstByUserIdOrderByLastMessageAtDesc(userId)
                .filter(c -> c.getLastMessageAt().isAfter(Instant.now().minus(RECENT)))
                .map(c -> {
                    List<ChatMessageView> list = messages.findByConversationIdOrderByIdAsc(c.getId()).stream()
                            .map(ChatMessage::toView).toList();
                    String lastUser = list.stream().filter(m -> m.role() == ChatRole.USER).reduce((a, b) -> b)
                            .map(ChatMessageView::content).orElse("");
                    return new ConversationView(c.getId(), list, Lang.of(lastUser).suggestions);
                })
                .orElse(new ConversationView(null, List.of(), Lang.EN.suggestions));
    }

    /**
     * Answers one message. Not one transaction: the model call can take seconds, so the user's
     * message and the reply are saved separately, and a model failure keeps the question.
     *
     * @throws ApiException AI_UNAVAILABLE when the model is down or over budget (the app then shows FAQs)
     */
    public ChatReplyResponse send(UUID userId, UUID conversationId, String text) {
        String question = text.strip();
        rateLimit(userId);
        Conversation conversation = conversationFor(userId, conversationId);
        messages.save(ChatMessage.user(conversation.getId(), question));
        Lang lang = Lang.of(question);
        Intent intent = Intent.classify(question);

        if (intent.escalates()) {
            TicketCategory category = switch (intent) {
                case SAFETY -> TicketCategory.SAFETY;
                case DISPUTE -> TicketCategory.DISPUTE;
                default -> TicketCategory.OTHER;
            };
            SupportTicket ticket = support.escalate(userId, conversation.getId(), category, question);
            String reply = (intent == Intent.SAFETY ? lang.safety : "") + lang.handedOff.formatted(ticket.getNumber());
            return finish(conversation, reply, intent, false, Source.TEMPLATE, null, null, ticket, lang, false);
        }
        if (intent == Intent.GREETING) {
            return finish(conversation, lang.greeting, intent, true, Source.TEMPLATE, null, null, null, lang, false);
        }

        List<KbArticle> facts = KnowledgeSearch.search(articles.findByActiveTrueOrderByTopicAscIdAsc(), question, 3);
        String userData = intent.needsUserData() ? userData(userId) : null;
        if (facts.isEmpty() && userData == null) {
            return unanswered(conversation, question, intent, lang, Source.TEMPLATE, null, null);
        }

        // Answers built only from the knowledge base are the same for everyone: cache them.
        String cacheKey = userData == null ? cacheKey(lang, question) : null;
        if (cacheKey != null) {
            String cached = redis.opsForValue().get(cacheKey);
            if (cached != null) {
                return finish(conversation, cached, intent, true, Source.CACHE, null, null, null, lang, false);
            }
        }

        spendBudget();
        long started = System.nanoTime();
        ChatModel.Reply reply;
        try {
            reply = model.chat(prompt(conversation, facts, userData, lang, question));
        } catch (ModelUnavailableException e) {
            log.warn("Chatbot model unavailable: {}", e.getMessage());
            throw new ApiException(ErrorCode.AI_UNAVAILABLE, "The assistant isn't available right now.");
        }
        int latency = (int) Duration.ofNanos(System.nanoTime() - started).toMillis();
        String answer = reply.text();
        if (answer.isBlank() || answer.toUpperCase(Locale.ROOT).contains("UNKNOWN")) {
            return unanswered(conversation, question, intent, lang, Source.MODEL, latency, reply);
        }
        if (cacheKey != null) {
            redis.opsForValue().set(cacheKey, answer, Duration.ofHours(6));
        }
        return finish(conversation, answer, intent, true, Source.MODEL, latency, reply, null, lang, false);
    }

    /** "Talk to a person": hands the conversation to the team. */
    public ChatReplyResponse escalate(UUID userId, UUID conversationId) {
        Conversation conversation = owned(userId, conversationId);
        List<ChatMessage> history = messages.findByConversationIdOrderByIdAsc(conversation.getId());
        String lastQuestion = history.reversed().stream().filter(m -> m.getRole() == ChatRole.USER)
                .map(ChatMessage::getContent).findFirst().orElse("Asked for a person from the support chat");
        Lang lang = Lang.of(lastQuestion);
        SupportTicket ticket = support.escalate(userId, conversation.getId(), TicketCategory.OTHER, lastQuestion);
        return finish(conversation, lang.handedOff.formatted(ticket.getNumber()), Intent.HUMAN, false, Source.TEMPLATE,
                null, null, ticket, lang, false);
    }

    @Transactional
    public void feedback(UUID userId, long messageId, boolean helpful) {
        ChatMessage m = messages.findById(messageId).filter(x -> x.getRole() == ChatRole.BOT)
                .orElseThrow(() -> new NotFoundException("Message", messageId));
        owned(userId, m.getConversationId());
        m.setFeedback(helpful);
    }

    // --- Steps ---

    private ChatReplyResponse unanswered(Conversation conversation, String question, Intent intent, Lang lang,
                                         Source source, Integer latency, ChatModel.Reply reply) {
        unanswered.save(new UnansweredQuestion(conversation.getId(), question, lang.code));
        return finish(conversation, lang.unknown, intent, false, source, latency, reply, null, lang, true);
    }

    private ChatReplyResponse finish(Conversation conversation, String text, Intent intent, boolean answered, Source source,
                                     Integer latency, ChatModel.Reply reply, SupportTicket ticket, Lang lang,
                                     boolean countsAsUnanswered) {
        int streak = conversation.replied(answered || !countsAsUnanswered);
        if (countsAsUnanswered && streak >= 2 && ticket == null) {
            // Two misses in a row: stop guessing and hand the chat to a person.
            ticket = support.escalate(conversation.getUserId(), conversation.getId(), TicketCategory.OTHER,
                    "The assistant couldn't answer: " + lastUserMessage(conversation));
            text = lang.unknownHandedOff.formatted(ticket.getNumber());
            conversation.resetStreak();
        }
        conversations.save(conversation);
        ChatMessage saved = messages.save(ChatMessage.bot(conversation.getId(), text, intent.name(), answered, source,
                latency, reply == null ? null : reply.promptTokens(), reply == null ? null : reply.outputTokens()));
        return new ChatReplyResponse(conversation.getId(), saved.toView(), ticket == null ? null : ticket.toSummary(),
                lang.suggestions);
    }

    private List<ChatModel.Message> prompt(Conversation conversation, List<KbArticle> facts, String userData, Lang lang,
                                           String question) {
        StringBuilder system = new StringBuilder("""
                You are the HomeFixr support assistant. HomeFixr is an app for booking plumbers, electricians and carpenters.
                Rules:
                - Answer ONLY with information from FACTS and USER DATA below. Never invent prices, times, policies or booking details.
                - If they do not answer the question, reply with exactly: UNKNOWN
                - At most 3 short sentences. No greetings, no lists.
                - You cannot change bookings or payments. Tell the user which button in the app to use.
                """);
        system.append("- Reply in ").append(lang.label).append(".\n\nFACTS:\n");
        if (facts.isEmpty()) {
            system.append("None\n");
        }
        for (KbArticle a : facts) {
            system.append("Q: ").append(a.getQuestion()).append("\nA: ").append(a.getAnswer()).append('\n');
        }
        system.append("\nUSER DATA:\n").append(userData == null ? "Not needed for this question\n" : userData);

        List<ChatModel.Message> list = new ArrayList<>();
        list.add(new ChatModel.Message("system", system.toString()));
        // Recent turns for follow-ups ("and the other one?"). The question just saved is the newest; skip it here.
        List<ChatMessage> recent = messages.findByConversationIdOrderByIdDesc(conversation.getId(),
                PageRequest.of(0, HISTORY + 1));
        for (ChatMessage m : recent.subList(Math.min(1, recent.size()), recent.size()).reversed()) {
            list.add(new ChatModel.Message(m.getRole() == ChatRole.USER ? "user" : "assistant", m.getContent()));
        }
        list.add(new ChatModel.Message("user", question));
        return list;
    }

    /** The caller's recent bookings, jobs and money, as plain lines for the prompt. */
    private String userData(UUID userId) {
        UserAccount me = users.get(userId);
        StringBuilder sb = new StringBuilder();
        if (me.has(Role.CUSTOMER)) {
            List<BookingSummary> active = bookings.customerBookings(userId, true);
            List<BookingSummary> past = bookings.customerBookings(userId, false).stream().limit(3).toList();
            if (active.isEmpty() && past.isEmpty()) {
                sb.append("The user has no bookings.\n");
            }
            for (BookingSummary b : active) {
                sb.append(bookingLine("Open booking", b)).append('\n');
            }
            for (BookingSummary b : past) {
                sb.append(bookingLine("Past booking", b));
                if (b.status() == BookingStatus.COMPLETED) {
                    sb.append(", ").append(paymentText(userId, b));
                }
                sb.append('\n');
            }
        }
        if (me.has(Role.WORKER)) {
            for (BookingSummary b : bookings.workerJobs(userId, true)) {
                sb.append(bookingLine("Open job", b)).append('\n');
            }
            var balance = payments.earnings(userId).balance();
            int sign = balance.signum();
            sb.append(sign > 0 ? "HomeFixr owes the worker ₹" + balance.toPlainString()
                    : sign < 0 ? "The worker owes HomeFixr ₹" + balance.negate().toPlainString() + " in commission"
                    : "The worker's earnings balance is settled").append(".\n");
        }
        return sb.isEmpty() ? "None\n" : sb.toString();
    }

    private static String bookingLine(String label, BookingSummary b) {
        return label + ": " + b.serviceName() + ", " + statusText(b.status())
                + ", " + (b.scheduledFor() == null ? "as soon as possible" : "slot " + WHEN.format(b.scheduledFor()))
                + (b.counterpartName() == null ? "" : ", with " + b.counterpartName())
                + ", booked " + WHEN.format(b.createdAt());
    }

    private String paymentText(UUID userId, BookingSummary b) {
        try {
            PaymentView p = payments.get(userId, b.id());
            String paid = switch (p.status()) {
                case DUE -> "payment of ₹" + p.amount().toPlainString() + " not made yet";
                case PAID -> "paid ₹" + p.amount().toPlainString();
                case PARTIALLY_REFUNDED -> "paid ₹" + p.amount().toPlainString() + ", ₹" + p.refundedAmount().toPlainString() + " refunded";
                case REFUNDED -> "paid ₹" + p.amount().toPlainString() + ", fully refunded";
            };
            return paid;
        } catch (ApiException e) {
            return "payment not started";
        }
    }

    private static String statusText(BookingStatus s) {
        return switch (s) {
            case REQUESTED -> "finding a worker";
            case ACCEPTED -> "worker assigned, not on the way yet";
            case ON_THE_WAY -> "worker on the way";
            case IN_PROGRESS -> "work in progress";
            case COMPLETED -> "completed";
            case CANCELLED -> "cancelled";
        };
    }

    private Conversation conversationFor(UUID userId, UUID conversationId) {
        return conversationId != null ? owned(userId, conversationId) : conversations.save(new Conversation(userId));
    }

    private Conversation owned(UUID userId, UUID conversationId) {
        return conversations.findById(conversationId).filter(c -> c.getUserId().equals(userId))
                .orElseThrow(() -> new NotFoundException("Conversation", conversationId));
    }

    private String lastUserMessage(Conversation conversation) {
        return messages.findByConversationIdOrderByIdDesc(conversation.getId(), PageRequest.of(0, 5)).stream()
                .filter(m -> m.getRole() == ChatRole.USER).map(ChatMessage::getContent).findFirst().orElse("");
    }

    private void rateLimit(UUID userId) {
        String key = "chat:rate:" + userId;
        Long n = redis.opsForValue().increment(key);
        if (n != null && n == 1) {
            redis.expire(key, Duration.ofHours(1));
        }
        if (n != null && n > props.hourlyMessagesPerUser()) {
            throw new ApiException(ErrorCode.RATE_LIMITED, "You've sent a lot of messages. Try again in a while.");
        }
    }

    /** Caps model calls per day across all users (the token/cost cap). */
    private void spendBudget() {
        String key = "chat:model-calls:" + LocalDate.now(IST);
        Long n = redis.opsForValue().increment(key);
        if (n != null && n == 1) {
            redis.expire(key, Duration.ofDays(2));
        }
        if (n != null && n > props.dailyModelCalls()) {
            throw new ApiException(ErrorCode.AI_UNAVAILABLE, "The assistant isn't available right now.");
        }
    }

    private String cacheKey(Lang lang, String question) {
        String version = redis.opsForValue().get(SupportService.KB_VERSION_KEY);
        String normal = String.join(" ", new TreeSet<>(KnowledgeSearch.words(question)));
        try {
            byte[] hash = MessageDigest.getInstance("SHA-256").digest(normal.getBytes(StandardCharsets.UTF_8));
            return "chat:answer:" + (version == null ? "0" : version) + ":" + lang.code + ":" + HexFormat.of().formatHex(hash);
        } catch (NoSuchAlgorithmException e) {
            throw new IllegalStateException(e);
        }
    }

    /** Reply language: Tamil when the message has Tamil script, otherwise English. Fixed texts per language. */
    private enum Lang {
        EN("en", "English",
                "Hi! I'm the HomeFixr assistant. Ask me about your bookings, payments, refunds or prices.",
                "Sorry, I don't know that yet. I can help with bookings, cancelling, payments, refunds and prices. Tap \"Talk to a person\" if you need the team.",
                "I couldn't answer that, so I've passed our chat to the HomeFixr team (ticket #%d). They'll reply in the app under Support.",
                "I've passed this to the HomeFixr team (ticket #%d). They'll read our chat and reply in the app under Support.",
                "If you are in danger, call 112 now. ",
                List.of("Where is my booking?", "Cancel a booking", "Refund status")),
        // Tamil texts: machine-written, to be checked by a native speaker before launch.
        TA("ta", "Tamil",
                "வணக்கம்! நான் HomeFixr உதவியாளர். உங்கள் முன்பதிவுகள், பணம் செலுத்துதல், பணம் திரும்பப் பெறுதல் அல்லது விலைகள் பற்றிக் கேளுங்கள்.",
                "மன்னிக்கவும், இது எனக்கு இன்னும் தெரியாது. முன்பதிவு, ரத்து, பணம் செலுத்துதல், பணம் திரும்பப் பெறுதல், விலை பற்றி உதவ முடியும். குழுவுடன் பேச \"Talk to a person\" ஐ அழுத்தவும்.",
                "இதற்கு என்னால் பதில் சொல்ல முடியவில்லை, எனவே நம் உரையாடலை HomeFixr குழுவிடம் அனுப்பியுள்ளேன் (டிக்கெட் #%d). அவர்கள் செயலியில் Support பகுதியில் பதில் தருவார்கள்.",
                "இதை HomeFixr குழுவிடம் அனுப்பியுள்ளேன் (டிக்கெட் #%d). அவர்கள் நம் உரையாடலைப் படித்து செயலியில் Support பகுதியில் பதில் தருவார்கள்.",
                "நீங்கள் ஆபத்தில் இருந்தால், உடனே 112 ஐ அழைக்கவும். ",
                List.of("என் முன்பதிவு எங்கே?", "முன்பதிவை ரத்து செய்", "பணம் திரும்பப் பெறும் நிலை"));

        final String code;
        final String label;
        final String greeting;
        final String unknown;
        final String unknownHandedOff;
        final String handedOff;
        final String safety;
        final List<String> suggestions;

        Lang(String code, String label, String greeting, String unknown, String unknownHandedOff, String handedOff,
             String safety, List<String> suggestions) {
            this.code = code;
            this.label = label;
            this.greeting = greeting;
            this.unknown = unknown;
            this.unknownHandedOff = unknownHandedOff;
            this.handedOff = handedOff;
            this.safety = safety;
            this.suggestions = suggestions;
        }

        static Lang of(String text) {
            return text.codePoints().anyMatch(c -> c >= 0x0B80 && c <= 0x0BFF) ? TA : EN;
        }
    }
}
