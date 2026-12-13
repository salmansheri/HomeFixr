package com.homefixr.backend.notifications.internal;

import com.homefixr.backend.bookings.BookingMessage;
import java.util.List;
import org.springframework.amqp.core.AnonymousQueue;
import org.springframework.amqp.core.Binding;
import org.springframework.amqp.core.BindingBuilder;
import org.springframework.amqp.core.Declarables;
import org.springframework.amqp.core.Queue;
import org.springframework.amqp.core.TopicExchange;
import org.springframework.amqp.rabbit.annotation.RabbitListener;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.web.socket.config.annotation.EnableWebSocket;
import org.springframework.web.socket.config.annotation.WebSocketConfigurer;
import org.springframework.web.socket.config.annotation.WebSocketHandlerRegistry;

/**
 * Every app instance gets its own short-lived queue on the booking exchange, so each one hears
 * every event and forwards it to the WebSocket clients connected to it.
 */
@Configuration
@EnableWebSocket
class RealtimeConfig implements WebSocketConfigurer {

    private final RealtimeHub hub;
    private final List<String> allowedOrigins;

    RealtimeConfig(RealtimeHub hub, @Value("${homefixr.cors.allowed-origins}") List<String> allowedOrigins) {
        this.hub = hub;
        this.allowedOrigins = allowedOrigins;
    }

    @Override
    public void registerWebSocketHandlers(WebSocketHandlerRegistry registry) {
        // Native apps send no Origin header and are always allowed; browsers must be on the CORS list.
        registry.addHandler(hub, "/ws/v1/events").setAllowedOrigins(allowedOrigins.toArray(String[]::new));
    }

    @Bean
    static Queue realtimeQueue() {
        return new AnonymousQueue(); // exclusive, auto-delete
    }

    @Bean
    static Declarables realtimeBinding(Queue realtimeQueue) {
        Binding binding = BindingBuilder.bind(realtimeQueue).to(new TopicExchange(BookingMessage.EXCHANGE))
                .with("booking.*");
        return new Declarables(binding);
    }

    @RabbitListener(queues = "#{realtimeQueue.name}")
    void onBookingMessage(BookingMessage m) {
        hub.deliver(m);
    }
}
