package com.homefixr.backend.payments.internal;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.core.env.Environment;
import org.springframework.web.client.RestClient;

/**
 * Picks the gateway from {@code homefixr.payments.razorpay.*}. Without a key id the stand-in is
 * used. Live keys ({@code rzp_live_}) are refused outside the prod profile, and prod refuses
 * anything but live keys, so development can never take real money.
 */
@Configuration
class PaymentConfig {

    private static final Logger log = LoggerFactory.getLogger(PaymentConfig.class);

    @Bean
    PaymentGateway paymentGateway(Environment env,
                                  @Value("${homefixr.payments.razorpay.key-id:}") String keyId,
                                  @Value("${homefixr.payments.razorpay.key-secret:}") String keySecret,
                                  @Value("${homefixr.payments.razorpay.webhook-secret:}") String webhookSecret) {
        boolean prod = env.matchesProfiles("prod");
        boolean live = keyId.startsWith("rzp_live_");
        if (prod && !live) {
            throw new IllegalStateException("prod needs live Razorpay keys (HOMEFIXR_RAZORPAY_KEY_ID=rzp_live_...)");
        }
        if (!prod && live) {
            throw new IllegalStateException("Live Razorpay keys can only be used with the prod profile; use rzp_test_ keys");
        }
        if (keyId.isBlank()) {
            log.warn("No Razorpay keys set: payments use the local stand-in and no money moves");
            return new StubGateway();
        }
        if (keySecret.isBlank()) {
            throw new IllegalStateException("Set HOMEFIXR_RAZORPAY_KEY_SECRET along with the key id");
        }
        if (webhookSecret.isBlank()) {
            log.warn("No Razorpay webhook secret: webhooks will be rejected; payments are confirmed by the checkout callback only");
        }
        return new RazorpayGateway(RestClient.builder(), keyId, keySecret, webhookSecret);
    }
}
