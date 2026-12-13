package com.homefixr.backend.notifications.internal;

import java.util.List;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.context.properties.EnableConfigurationProperties;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.web.client.RestClient;

/** Expo's push service when enabled (it delivers through FCM on Android); otherwise pushes are only logged. */
@Configuration
@EnableConfigurationProperties(NotificationProperties.class)
class PushConfig {

    private static final Logger log = LoggerFactory.getLogger(PushConfig.class);

    @Bean
    PushSender pushSender(NotificationProperties props) {
        if (props.expoEnabled()) {
            return new ExpoPushSender(RestClient.builder(), props.expoAccessToken());
        }
        return pushes -> {
            pushes.forEach(p -> log.info("Push (not sent, dev) to {}: {} / {} {}", abbreviate(p.token()), p.title(),
                    p.body(), p.data()));
            return List.of();
        };
    }

    private static String abbreviate(String token) {
        return token.length() <= 24 ? token : token.substring(0, 24) + "…";
    }
}
