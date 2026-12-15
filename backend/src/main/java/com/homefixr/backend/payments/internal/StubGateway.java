package com.homefixr.backend.payments.internal;

import java.util.UUID;

/**
 * Local stand-in for Razorpay when no keys are set: links point at a test page served by this
 * backend (PaymentCallbackController), which signs its callback with the stub secret, so the same
 * verification code runs as with Razorpay. No money moves and nothing leaves the machine.
 */
class StubGateway implements PaymentGateway {

    static final String SECRET = "stub-secret-not-for-real-payments";
    static final String PAGE_PATH = "/api/v1/payments/stub/pay/";

    @Override
    public Link createLink(String referenceId, long amountPaise, String description, String callbackUrl) {
        String id = "plink_stub_" + random();
        // The test page lives next to the callback on this backend.
        String base = callbackUrl.substring(0, callbackUrl.indexOf("/api/v1/"));
        return new Link(id, base + PAGE_PATH + id);
    }

    @Override
    public String refund(String gatewayPaymentId, long amountPaise) {
        return "rfnd_stub_" + random();
    }

    @Override
    public String keySecret() { return SECRET; }

    @Override
    public String webhookSecret() { return SECRET; }

    @Override
    public boolean isStub() { return true; }

    static String random() {
        return UUID.randomUUID().toString().replace("-", "").substring(0, 14);
    }
}
