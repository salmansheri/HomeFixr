package com.homefixr.backend.notifications.internal;

import org.springframework.boot.context.properties.ConfigurationProperties;

/** {@code homefixr.push.*}. */
@ConfigurationProperties("homefixr.push")
public record NotificationProperties(boolean expoEnabled, String expoAccessToken) {}
