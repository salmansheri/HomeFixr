package com.homefixr.backend.support.internal;

import java.time.Duration;
import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.boot.context.properties.EnableConfigurationProperties;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

/** {@code homefixr.ai.*}: the chatbot's model and its limits. */
@ConfigurationProperties("homefixr.ai")
public record AiProperties(String baseUrl, String model, Duration timeout, int maxOutputTokens,
                           int hourlyMessagesPerUser, int dailyModelCalls) {

    @Configuration
    @EnableConfigurationProperties(AiProperties.class)
    static class AiConfig {

        @Bean
        ChatModel chatModel(AiProperties props) {
            return new OllamaChatModel(props);
        }
    }
}
