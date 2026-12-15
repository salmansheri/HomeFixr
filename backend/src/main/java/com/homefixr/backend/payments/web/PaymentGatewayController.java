package com.homefixr.backend.payments.web;

import com.homefixr.backend.payments.PaymentService;
import com.homefixr.backend.payments.PaymentService.CallbackOutcome;
import com.homefixr.backend.payments.PaymentService.StubCheckout;
import io.swagger.v3.oas.annotations.Hidden;
import org.springframework.http.MediaType;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.util.HtmlUtils;

/**
 * Public endpoints Razorpay and the customer's browser call (no bearer token; trust comes from the
 * HMAC signatures). Not part of the app's API contract.
 */
@Hidden
@RestController
@RequestMapping("/api/v1/payments")
public class PaymentGatewayController {

    private final PaymentService payments;

    PaymentGatewayController(PaymentService payments) {
        this.payments = payments;
    }

    /** Where Razorpay sends the browser after the payment link. */
    @GetMapping(value = "/razorpay/callback", produces = MediaType.TEXT_HTML_VALUE)
    public String callback(@RequestParam(name = "razorpay_payment_id", required = false) String paymentId,
                           @RequestParam(name = "razorpay_payment_link_id", required = false) String linkId,
                           @RequestParam(name = "razorpay_payment_link_reference_id", required = false) String referenceId,
                           @RequestParam(name = "razorpay_payment_link_status", required = false) String status,
                           @RequestParam(name = "razorpay_signature", required = false) String signature) {
        CallbackOutcome outcome = payments.onCallback(paymentId, linkId, referenceId, status, signature);
        return switch (outcome) {
            case PAID -> page("Payment received", "Thank you. Go back to the HomeFixr app to see your receipt.");
            case NOT_PAID -> page("Payment not completed", "Nothing was charged. Go back to the HomeFixr app to try again or pay in cash.");
            case INVALID -> page("Couldn't confirm the payment", "Go back to the HomeFixr app. If money left your account, it will show there shortly or be refunded.");
        };
    }

    @PostMapping("/razorpay/webhook")
    public void webhook(@RequestBody String body,
                        @RequestHeader(name = "X-Razorpay-Signature", required = false) String signature) {
        payments.onWebhook(body, signature);
    }

    /** The local stand-in's checkout page (only without Razorpay keys). */
    @GetMapping(value = "/stub/pay/{linkId}", produces = MediaType.TEXT_HTML_VALUE)
    public String stubPage(@PathVariable String linkId) {
        StubCheckout c = payments.stubCheckout(linkId);
        String service = HtmlUtils.htmlEscape(c.serviceName());
        return page("Test payment", "This is HomeFixr's test checkout. No real money moves.</p>"
                + "<p><strong>" + service + ": ₹" + c.amount() + "</strong></p>"
                + "<p><a class=\"btn\" href=\"../../razorpay/callback?" + HtmlUtils.htmlEscape(c.paidCallbackQuery())
                + "\">Pay ₹" + c.amount() + " (test)</a></p><p><a href=\"../../razorpay/callback"
                + "?razorpay_payment_link_status=cancelled\">Cancel</a>");
    }

    private static String page(String title, String body) {
        return """
                <!doctype html><html lang="en"><head><meta charset="utf-8">
                <meta name="viewport" content="width=device-width, initial-scale=1"><title>%s</title>
                <style>body{font:16px/1.5 system-ui,sans-serif;max-width:28rem;margin:3rem auto;padding:0 1.25rem;color:#1a1a1a}
                h1{font-size:1.4rem}.btn{display:inline-block;padding:.8rem 1.4rem;border-radius:.6rem;background:#1a1a1a;color:#fff;text-decoration:none}</style>
                </head><body><h1>%s</h1><p>%s</p></body></html>
                """.formatted(title, title, body);
    }
}
