package com.homefixr.backend.bookings.internal;

import com.homefixr.backend.bookings.BookingMessage;
import com.homefixr.backend.bookings.BookingProperties;
import org.springframework.boot.context.properties.EnableConfigurationProperties;
import java.time.Duration;
import java.util.UUID;
import org.springframework.amqp.core.Binding;
import org.springframework.amqp.core.BindingBuilder;
import org.springframework.amqp.core.Declarables;
import org.springframework.amqp.core.DirectExchange;
import org.springframework.amqp.core.FanoutExchange;
import org.springframework.amqp.core.Queue;
import org.springframework.amqp.core.QueueBuilder;
import org.springframework.amqp.core.TopicExchange;
import org.springframework.amqp.rabbit.annotation.RabbitListener;
import org.springframework.amqp.rabbit.core.RabbitTemplate;
import org.springframework.amqp.support.converter.JacksonJsonMessageConverter;
import org.springframework.amqp.support.converter.MessageConverter;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.transaction.event.TransactionPhase;
import org.springframework.transaction.event.TransactionalEventListener;

/**
 * RabbitMQ topology for bookings and the bridge to it.
 *
 * <ul>
 *   <li>{@code homefixr.bookings} (topic): {@link BookingMessage}s for push notifications and realtime.</li>
 *   <li>{@code homefixr.dispatch} (direct): {@code round} starts a dispatch round; {@code wait.asap} and
 *       {@code wait.scheduled} park a message with an expiry and no consumer, so when the offer window
 *       ends RabbitMQ dead-letters it back as {@code timeout}. One wait queue per window length, so a
 *       long expiry never holds up a short one.</li>
 *   <li>{@code homefixr.dead} (fanout): messages a consumer still failed after its retries.</li>
 * </ul>
 *
 * Messages are sent only after the database transaction commits, so consumers never see a change
 * that was rolled back. (A crash between commit and send loses the message; an outbox table would
 * close that gap if it ever matters.)
 */
@Configuration
@EnableConfigurationProperties(BookingProperties.class)
public class BookingMessaging {

    /** Internal: ask the dispatcher to run a round, or to time one out after {@code wait}. */
    public record DispatchCommand(UUID bookingId, int round, Duration delay, boolean asap) {

        public static DispatchCommand round(UUID bookingId, int round) {
            return new DispatchCommand(bookingId, round, null, false);
        }

        public static DispatchCommand timeoutAfter(UUID bookingId, int round, Duration wait, boolean asap) {
            return new DispatchCommand(bookingId, round, wait, asap);
        }
    }

    /** The JSON body of dispatch messages. */
    public record DispatchPayload(UUID bookingId, int round) {}

    static final String DISPATCH = "homefixr.dispatch";
    static final String DEAD = "homefixr.dead";
    static final String ROUNDS_QUEUE = "dispatch.rounds";
    static final String TIMEOUTS_QUEUE = "dispatch.timeouts";

    private final RabbitTemplate rabbit;
    private final Dispatcher dispatcher;

    BookingMessaging(RabbitTemplate rabbit, Dispatcher dispatcher) {
        this.rabbit = rabbit;
        this.dispatcher = dispatcher;
    }

    @Bean
    static MessageConverter jsonMessageConverter() {
        return new JacksonJsonMessageConverter("com.homefixr.backend.*");
    }

    @Bean
    static Declarables bookingTopology() {
        DirectExchange dispatch = new DirectExchange(DISPATCH);
        FanoutExchange dead = new FanoutExchange(DEAD);
        Queue deadLetters = QueueBuilder.durable("homefixr.dead.letters").build();
        Queue rounds = QueueBuilder.durable(ROUNDS_QUEUE).deadLetterExchange(DEAD).build();
        Queue timeouts = QueueBuilder.durable(TIMEOUTS_QUEUE).deadLetterExchange(DEAD).build();
        Queue waitAsap = waitQueue("dispatch.wait.asap");
        Queue waitScheduled = waitQueue("dispatch.wait.scheduled");
        return new Declarables(
                new TopicExchange(BookingMessage.EXCHANGE), dispatch, dead,
                deadLetters, rounds, timeouts, waitAsap, waitScheduled,
                BindingBuilder.bind(deadLetters).to(dead),
                bind(rounds, dispatch, "round"),
                bind(timeouts, dispatch, "timeout"),
                bind(waitAsap, dispatch, "wait.asap"),
                bind(waitScheduled, dispatch, "wait.scheduled"));
    }

    private static Queue waitQueue(String name) {
        return QueueBuilder.durable(name).deadLetterExchange(DISPATCH).deadLetterRoutingKey("timeout").build();
    }

    private static Binding bind(Queue queue, DirectExchange exchange, String key) {
        return BindingBuilder.bind(queue).to(exchange).with(key);
    }

    // --- Outgoing, after commit ---

    @TransactionalEventListener(phase = TransactionPhase.AFTER_COMMIT, fallbackExecution = true)
    void send(BookingMessage message) {
        rabbit.convertAndSend(BookingMessage.EXCHANGE, message.routingKey(), message);
    }

    @TransactionalEventListener(phase = TransactionPhase.AFTER_COMMIT, fallbackExecution = true)
    void send(DispatchCommand command) {
        DispatchPayload payload = new DispatchPayload(command.bookingId(), command.round());
        if (command.delay() == null) {
            rabbit.convertAndSend(DISPATCH, "round", payload);
        } else {
            String expiry = String.valueOf(command.delay().toMillis());
            rabbit.convertAndSend(DISPATCH, command.asap() ? "wait.asap" : "wait.scheduled", payload, m -> {
                m.getMessageProperties().setExpiration(expiry);
                return m;
            });
        }
    }

    // --- Incoming ---

    @RabbitListener(queues = ROUNDS_QUEUE)
    void onRound(DispatchPayload payload) {
        dispatcher.runRound(payload.bookingId(), payload.round());
    }

    @RabbitListener(queues = TIMEOUTS_QUEUE)
    void onTimeout(DispatchPayload payload) {
        dispatcher.endRound(payload.bookingId(), payload.round());
    }
}
