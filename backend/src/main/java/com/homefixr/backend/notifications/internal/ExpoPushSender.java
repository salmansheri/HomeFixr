package com.homefixr.backend.notifications.internal;

import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.MediaType;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientException;

/** Sends through https://exp.host (Expo push service), in batches of up to 100. */
class ExpoPushSender implements PushSender {

    private static final Logger log = LoggerFactory.getLogger(ExpoPushSender.class);
    private static final int BATCH = 100;

    record Ticket(String status, String message, Map<String, Object> details) {}

    record Response(List<Ticket> data) {}

    private final RestClient http;

    ExpoPushSender(RestClient.Builder builder, String accessToken) {
        RestClient.Builder b = builder.baseUrl("https://exp.host/--/api/v2/push/send");
        if (accessToken != null && !accessToken.isBlank()) {
            b = b.defaultHeader("Authorization", "Bearer " + accessToken);
        }
        this.http = b.build();
    }

    @Override
    public List<String> send(List<Push> pushes) {
        List<String> dead = new ArrayList<>();
        for (int i = 0; i < pushes.size(); i += BATCH) {
            List<Push> batch = pushes.subList(i, Math.min(pushes.size(), i + BATCH));
            List<Map<String, Object>> body = batch.stream().map(p -> Map.<String, Object>of(
                    "to", p.token(), "title", p.title(), "body", p.body(), "data", p.data(),
                    "sound", "default", "priority", "high", "channelId", "bookings")).toList();
            try {
                Response res = http.post().contentType(MediaType.APPLICATION_JSON).body(body).retrieve()
                        .body(Response.class);
                List<Ticket> tickets = res == null || res.data() == null ? List.of() : res.data();
                for (int t = 0; t < tickets.size(); t++) {
                    Ticket ticket = tickets.get(t);
                    if ("error".equals(ticket.status())) {
                        Object code = ticket.details() == null ? null : ticket.details().get("error");
                        if ("DeviceNotRegistered".equals(code)) {
                            dead.add(batch.get(t).token());
                        } else {
                            log.warn("Expo push error: {} {}", code, ticket.message());
                        }
                    }
                }
            } catch (RestClientException e) {
                // Push is best effort; the apps also refresh over the WebSocket and by polling.
                log.warn("Expo push request failed: {}", e.getMessage());
            }
        }
        return dead;
    }
}
