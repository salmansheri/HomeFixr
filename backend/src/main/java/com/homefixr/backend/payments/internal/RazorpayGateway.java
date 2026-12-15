package com.homefixr.backend.payments.internal;

import java.util.Map;
import org.springframework.http.MediaType;
import org.springframework.web.client.RestClient;

/** Razorpay's REST API (https://razorpay.com/docs/api/), basic auth with the key id and secret. */
class RazorpayGateway implements PaymentGateway {

    record LinkResponse(String id, String short_url) {}

    record RefundResponse(String id) {}

    private final RestClient http;
    private final String keySecret;
    private final String webhookSecret;

    RazorpayGateway(RestClient.Builder builder, String keyId, String keySecret, String webhookSecret) {
        this.http = builder.baseUrl("https://api.razorpay.com/v1")
                .defaultHeaders(h -> h.setBasicAuth(keyId, keySecret))
                .build();
        this.keySecret = keySecret;
        this.webhookSecret = webhookSecret;
    }

    @Override
    public Link createLink(String referenceId, long amountPaise, String description, String callbackUrl) {
        Map<String, Object> body = Map.of(
                "amount", amountPaise,
                "currency", "INR",
                "reference_id", referenceId,
                "description", description,
                "callback_url", callbackUrl,
                "callback_method", "get",
                "reminder_enable", false);
        LinkResponse res = http.post().uri("/payment_links").contentType(MediaType.APPLICATION_JSON).body(body)
                .retrieve().body(LinkResponse.class);
        if (res == null || res.id() == null) {
            throw new IllegalStateException("Razorpay returned no payment link");
        }
        return new Link(res.id(), res.short_url());
    }

    @Override
    public String refund(String gatewayPaymentId, long amountPaise) {
        RefundResponse res = http.post().uri("/payments/{id}/refund", gatewayPaymentId)
                .contentType(MediaType.APPLICATION_JSON).body(Map.of("amount", amountPaise))
                .retrieve().body(RefundResponse.class);
        if (res == null || res.id() == null) {
            throw new IllegalStateException("Razorpay returned no refund");
        }
        return res.id();
    }

    @Override
    public String keySecret() { return keySecret; }

    @Override
    public String webhookSecret() { return webhookSecret; }

    @Override
    public boolean isStub() { return false; }
}
