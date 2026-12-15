package com.homefixr.backend.payments.internal;

import java.nio.charset.StandardCharsets;
import java.security.GeneralSecurityException;
import java.security.MessageDigest;
import java.util.HexFormat;
import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;

/**
 * Razorpay, or a local stand-in when no keys are configured. Payments are collected through
 * payment links (Razorpay's hosted checkout, UPI and cards), which work from any phone browser
 * without a native SDK.
 */
public interface PaymentGateway {

    record Link(String id, String url) {}

    /** {@code referenceId} is unique per link; {@code callbackUrl} is where the browser returns after paying. */
    Link createLink(String referenceId, long amountPaise, String description, String callbackUrl);

    /** Refunds part or all of a captured payment; returns the refund id. */
    String refund(String gatewayPaymentId, long amountPaise);

    /** Signs checkout callbacks. */
    String keySecret();

    /** Signs webhooks. */
    String webhookSecret();

    boolean isStub();

    static String hmacSha256Hex(String secret, String payload) {
        try {
            Mac mac = Mac.getInstance("HmacSHA256");
            mac.init(new SecretKeySpec(secret.getBytes(StandardCharsets.UTF_8), "HmacSHA256"));
            return HexFormat.of().formatHex(mac.doFinal(payload.getBytes(StandardCharsets.UTF_8)));
        } catch (GeneralSecurityException e) {
            throw new IllegalStateException(e);
        }
    }

    /** Constant-time check of a hex HMAC signature. */
    static boolean signatureMatches(String secret, String payload, String signature) {
        if (signature == null || secret == null || secret.isEmpty()) {
            return false;
        }
        byte[] expected = hmacSha256Hex(secret, payload).getBytes(StandardCharsets.UTF_8);
        return MessageDigest.isEqual(expected, signature.getBytes(StandardCharsets.UTF_8));
    }
}
