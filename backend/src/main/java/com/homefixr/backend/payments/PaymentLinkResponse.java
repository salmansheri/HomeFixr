package com.homefixr.backend.payments;

/** Open {@code url} in a browser to pay; the app then refreshes the payment. */
public record PaymentLinkResponse(String url, boolean testMode) {}
