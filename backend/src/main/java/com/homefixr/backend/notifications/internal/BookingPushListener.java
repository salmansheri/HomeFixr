package com.homefixr.backend.notifications.internal;

import com.homefixr.backend.bookings.Actor;
import com.homefixr.backend.bookings.BookingMessage;
import com.homefixr.backend.notifications.PushService;
import java.time.Duration;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import org.springframework.amqp.core.Binding;
import org.springframework.amqp.core.BindingBuilder;
import org.springframework.amqp.core.Declarables;
import org.springframework.amqp.core.Queue;
import org.springframework.amqp.core.QueueBuilder;
import org.springframework.amqp.core.TopicExchange;
import org.springframework.amqp.rabbit.annotation.RabbitListener;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.data.redis.core.StringRedisTemplate;

/**
 * Turns booking events into push notifications. The queue is durable, so events published while
 * the app is down are still delivered; a Redis marker per event makes redelivery send nothing twice.
 */
@Configuration
class BookingPushListener {

    static final String QUEUE = "notifications.push";
    private static final Duration DEDUPE_FOR = Duration.ofDays(1);

    private final PushService push;
    private final StringRedisTemplate redis;

    BookingPushListener(PushService push, StringRedisTemplate redis) {
        this.push = push;
        this.redis = redis;
    }

    @Bean
    static Declarables pushQueue() {
        Queue queue = QueueBuilder.durable(QUEUE).deadLetterExchange("homefixr.dead").build();
        TopicExchange bookings = new TopicExchange(BookingMessage.EXCHANGE);
        Binding binding = BindingBuilder.bind(queue).to(bookings).with("booking.*");
        return new Declarables(queue, bookings, binding);
    }

    @RabbitListener(queues = QUEUE)
    void onBookingMessage(BookingMessage m) {
        String key = "push:sent:%s:%s:%s:%s".formatted(m.bookingId(), m.type(), m.status(), m.occurredAt());
        if (!Boolean.TRUE.equals(redis.opsForValue().setIfAbsent(key, "1", DEDUPE_FOR))) {
            return;
        }
        try {
            deliver(m);
        } catch (RuntimeException e) {
            redis.delete(key); // let the retry send it
            throw e;
        }
    }

    private void deliver(BookingMessage m) {
        String service = m.serviceName();
        switch (m.type()) {
            case OFFERED -> push.send(m.workerIds(), "New job request", service + " nearby. Tap to see it before it's gone.",
                    data(m, "/offers/" + m.bookingId()));
            case OFFERS_CLOSED -> { } // the app refreshes over the WebSocket; no push needed
            case STATUS_CHANGED -> statusChanged(m, service);
            case PAYMENT_UPDATED -> {
                if (m.actor() == Actor.CUSTOMER) {
                    toWorker(m, "Payment received", "The customer paid online for the " + service + " job.",
                            "/jobs/" + m.bookingId());
                } else if (m.actor() == Actor.ADMIN) {
                    toCustomer(m, "Refund issued", "HomeFixr refunded your " + service + " payment.",
                            "/bookings/" + m.bookingId());
                }
            }
            case CHAT_MESSAGE -> {
                // The text stays in the app; the push only says there is a message.
                if (m.actor() == Actor.CUSTOMER) {
                    toWorker(m, "New message", "The customer wrote about the " + service + " job.",
                            "/chat/" + m.bookingId());
                } else {
                    toCustomer(m, "New message", "Your worker wrote about the " + service + " job.",
                            "/chat/" + m.bookingId());
                }
            }
        }
    }

    private void statusChanged(BookingMessage m, String service) {
        String customerUrl = "/bookings/" + m.bookingId();
        String workerUrl = "/jobs/" + m.bookingId();
        switch (m.status()) {
            case ACCEPTED -> {
                boolean reassigned = m.actor() == Actor.ADMIN && !m.workerIds().isEmpty();
                if (reassigned) {
                    toCustomer(m, "Your worker has changed", "HomeFixr assigned a new worker to your " + service
                            + " booking.", customerUrl);
                } else {
                    toCustomer(m, "Booking confirmed", "A worker accepted your " + service + " booking.", customerUrl);
                }
                if (m.actor() == Actor.ADMIN) {
                    toWorker(m, "New job assigned", "HomeFixr assigned you a " + service + " job.", workerUrl);
                    toPrevious(m, "Job reassigned", "Your " + service + " job was moved to another worker.");
                }
            }
            case ON_THE_WAY -> toCustomer(m, "Your worker is on the way", service, customerUrl);
            case IN_PROGRESS -> toCustomer(m, "Work has started", service, customerUrl);
            case COMPLETED -> toCustomer(m, "Job completed", "Your " + service + " job is done.", customerUrl);
            case CANCELLED -> cancelled(m, service, customerUrl, workerUrl);
            case REQUESTED -> { }
        }
    }

    private void cancelled(BookingMessage m, String service, String customerUrl, String workerUrl) {
        switch (m.actor()) {
            case SYSTEM -> toCustomer(m, "No worker available",
                    "Nobody could take your " + service + " booking. Try another time slot.", customerUrl);
            case CUSTOMER -> toPrevious(m, "Job cancelled", "The customer cancelled the " + service + " job.");
            case WORKER -> toCustomer(m, "Worker cancelled",
                    "Your worker cancelled. You can book again from the service page.", customerUrl);
            case ADMIN -> {
                toCustomer(m, "Booking cancelled", "HomeFixr cancelled your " + service + " booking.", customerUrl);
                toPrevious(m, "Job cancelled", "HomeFixr cancelled the " + service + " job.");
            }
        }
    }

    private void toCustomer(BookingMessage m, String title, String body, String url) {
        push.send(List.of(m.customerId()), title, body, data(m, url));
    }

    private void toWorker(BookingMessage m, String title, String body, String url) {
        if (m.workerId() != null) {
            push.send(List.of(m.workerId()), title, body, data(m, url));
        }
    }

    /** Workers listed on the event, i.e. the one who had the job before this change. */
    private void toPrevious(BookingMessage m, String title, String body) {
        List<UUID> previous = m.workerIds().stream().filter(id -> !id.equals(m.workerId())).toList();
        push.send(previous, title, body, data(m, "/jobs"));
    }

    private static Map<String, String> data(BookingMessage m, String url) {
        return Map.of("bookingId", m.bookingId().toString(), "url", url);
    }
}
