package com.homefixr.backend.auth.internal;

import java.time.Duration;
import java.util.List;
import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.boot.context.properties.bind.DefaultValue;

/**
 * {@code homefixr.auth.*}. The dev defaults in application.yaml (JWT secret, fixed OTP, admin phone)
 * must be overridden outside local development; the app refuses to start in the {@code prod}
 * profile with the dev JWT secret.
 */
@ConfigurationProperties("homefixr.auth")
public record AuthProperties(
        String jwtSecret,
        @DefaultValue("15m") Duration accessTokenTtl,
        @DefaultValue("30d") Duration refreshTokenTtl,
        @DefaultValue List<String> adminPhones,
        @DefaultValue Otp otp) {

    public record Otp(
            String fixedCode,
            @DefaultValue("5m") Duration ttl,
            @DefaultValue("30s") Duration resendCooldown,
            @DefaultValue("5") int maxSendsPerHour,
            @DefaultValue("5") int maxAttempts) {}
}
