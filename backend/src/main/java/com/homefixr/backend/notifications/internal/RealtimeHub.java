package com.homefixr.backend.notifications.internal;

import com.homefixr.backend.bookings.BookingMessage;
import com.homefixr.backend.common.security.UserAuthentication;
import java.io.IOException;
import java.time.Instant;
import java.util.LinkedHashSet;
import java.util.Map;
import java.util.Set;
import java.util.UUID;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.Executors;
import java.util.concurrent.ScheduledExecutorService;
import java.util.concurrent.TimeUnit;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.core.convert.converter.Converter;
import org.springframework.security.authentication.AbstractAuthenticationToken;
import org.springframework.security.core.AuthenticationException;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.security.oauth2.jwt.JwtDecoder;
import org.springframework.security.oauth2.jwt.JwtException;
import org.springframework.stereotype.Component;
import org.springframework.web.socket.CloseStatus;
import org.springframework.web.socket.PingMessage;
import org.springframework.web.socket.TextMessage;
import org.springframework.web.socket.WebSocketSession;
import org.springframework.web.socket.handler.ConcurrentWebSocketSessionDecorator;
import org.springframework.web.socket.handler.TextWebSocketHandler;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.json.JsonMapper;

/**
 * {@code /ws/v1/events}: live booking updates for the apps. The client's first message must be
 * {@code {"type":"auth","token":"<access token>"}} (browsers can't set headers on a WebSocket);
 * unauthenticated connections are closed after 10 seconds. Server messages are small hints,
 * {@code {"type","bookingId","status"}}: clients refetch over REST, which stays the source of truth.
 * Admin connections get every booking event, for the admin panel's live lists.
 */
@Component
class RealtimeHub extends TextWebSocketHandler {

    private static final Logger log = LoggerFactory.getLogger(RealtimeHub.class);
    private static final String USER = "userId";
    private static final String DECORATED = "decorated";
    private static final long AUTH_TIMEOUT_SECONDS = 10;

    private final JwtDecoder jwtDecoder;
    private final Converter<Jwt, AbstractAuthenticationToken> authConverter;
    private final JsonMapper json;
    private final Map<UUID, Set<WebSocketSession>> byUser = new ConcurrentHashMap<>();
    private final Set<WebSocketSession> admins = ConcurrentHashMap.newKeySet();
    private final ScheduledExecutorService timer = Executors.newSingleThreadScheduledExecutor(r -> {
        Thread t = new Thread(r, "realtime-timer");
        t.setDaemon(true);
        return t;
    });

    RealtimeHub(JwtDecoder jwtDecoder, Converter<Jwt, AbstractAuthenticationToken> authConverter, JsonMapper json) {
        this.jwtDecoder = jwtDecoder;
        this.authConverter = authConverter;
        this.json = json;
        // Keeps idle connections alive through mobile carriers' NAT timeouts.
        timer.scheduleAtFixedRate(this::pingAll, 25, 25, TimeUnit.SECONDS);
    }

    @Override
    public void afterConnectionEstablished(WebSocketSession raw) {
        timer.schedule(() -> {
            if (raw.isOpen() && raw.getAttributes().get(USER) == null) {
                close(raw, CloseStatus.POLICY_VIOLATION.withReason("auth required"));
            }
        }, AUTH_TIMEOUT_SECONDS, TimeUnit.SECONDS);
    }

    @Override
    protected void handleTextMessage(WebSocketSession raw, TextMessage message) {
        JsonNode node;
        try {
            node = json.readTree(message.getPayload());
        } catch (RuntimeException e) {
            close(raw, CloseStatus.BAD_DATA);
            return;
        }
        if (!"auth".equals(node.path("type").asString(""))) {
            return; // nothing else is expected from clients
        }
        UserAuthentication auth;
        try {
            Jwt jwt = jwtDecoder.decode(node.path("token").asString(""));
            auth = (UserAuthentication) authConverter.convert(jwt);
        } catch (JwtException | AuthenticationException | ClassCastException e) {
            close(raw, CloseStatus.POLICY_VIOLATION.withReason("invalid token"));
            return;
        }
        UUID userId = auth.getPrincipal();
        UUID previous = (UUID) raw.getAttributes().put(USER, userId);
        if (previous != null) {
            return; // re-auth with a fresh token on the same connection
        }
        WebSocketSession session = new ConcurrentWebSocketSessionDecorator(raw, 5_000, 64 * 1024);
        raw.getAttributes().put(DECORATED, session);
        byUser.computeIfAbsent(userId, k -> ConcurrentHashMap.newKeySet()).add(session);
        if (auth.hasRole("ADMIN")) {
            admins.add(session);
        }
        send(session, Map.of("type", "READY"));
    }

    @Override
    public void afterConnectionClosed(WebSocketSession raw, CloseStatus status) {
        UUID userId = (UUID) raw.getAttributes().get(USER);
        Object decorated = raw.getAttributes().get(DECORATED);
        if (decorated != null) {
            admins.remove(decorated);
        }
        if (userId != null && decorated != null) {
            byUser.computeIfPresent(userId, (k, set) -> {
                set.remove(decorated);
                return set.isEmpty() ? null : set;
            });
        }
    }

    /** Called for every booking event this instance receives. */
    void deliver(BookingMessage m) {
        Set<UUID> recipients = new LinkedHashSet<>(m.workerIds());
        if (m.type() == BookingMessage.Type.STATUS_CHANGED || m.type() == BookingMessage.Type.PAYMENT_UPDATED
                || m.type() == BookingMessage.Type.CHAT_MESSAGE) {
            recipients.add(m.customerId());
            if (m.workerId() != null) {
                recipients.add(m.workerId());
            }
        }
        Map<String, Object> body = Map.of("type", m.type().name(), "bookingId", m.bookingId().toString(),
                "status", m.status().name(), "at", m.occurredAt().toString());
        Set<WebSocketSession> sessions = new LinkedHashSet<>(admins);
        for (UUID userId : recipients) {
            sessions.addAll(byUser.getOrDefault(userId, Set.of()));
        }
        sessions.forEach(s -> send(s, body));
    }

    private void send(WebSocketSession session, Map<String, ?> body) {
        try {
            session.sendMessage(new TextMessage(json.writeValueAsString(body)));
        } catch (IOException | RuntimeException e) {
            log.debug("Realtime send failed: {}", e.getMessage());
        }
    }

    private void pingAll() {
        byUser.values().forEach(set -> set.forEach(s -> {
            try {
                s.sendMessage(new PingMessage());
            } catch (IOException | RuntimeException e) {
                log.debug("Ping failed at {}: {}", Instant.now(), e.getMessage());
            }
        }));
    }

    private static void close(WebSocketSession s, CloseStatus status) {
        try {
            s.close(status);
        } catch (IOException ignored) {
            // already gone
        }
    }
}
