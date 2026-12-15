package com.homefixr.backend.payments.web;

import com.homefixr.backend.payments.EarningsView;
import com.homefixr.backend.payments.PaymentLinkResponse;
import com.homefixr.backend.payments.PaymentService;
import com.homefixr.backend.payments.PaymentView;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import java.util.UUID;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.servlet.support.ServletUriComponentsBuilder;

@Tag(name = "Payments")
@RestController
@RequestMapping("/api/v1")
public class PaymentController {

    private final PaymentService payments;

    PaymentController(PaymentService payments) {
        this.payments = payments;
    }

    @Operation(summary = "A completed booking's payment",
            description = "For its customer or worker. Once paid it carries the receipt number. 409 INVALID_STATE before completion.")
    @GetMapping("/bookings/{id}/payment")
    public PaymentView get(@AuthenticationPrincipal UUID userId, @PathVariable UUID id) {
        return payments.get(userId, id);
    }

    @Operation(summary = "Pay online",
            description = "Customer only. Returns a Razorpay payment link (UPI or card) to open in a browser; the same link until it's paid. Then refetch the payment. testMode: the local stand-in, no real money.")
    @PostMapping("/bookings/{id}/payment/link")
    public PaymentLinkResponse link(@AuthenticationPrincipal UUID userId, @PathVariable UUID id) {
        return payments.link(userId, id, ServletUriComponentsBuilder.fromCurrentContextPath().toUriString());
    }

    @Operation(summary = "Confirm a cash payment", description = "The job's worker, after the customer paid in cash. Repeating it is a no-op.")
    @PostMapping("/worker/jobs/{id}/cash-received")
    public PaymentView cashReceived(@AuthenticationPrincipal UUID workerId, @PathVariable UUID id) {
        return payments.confirmCash(workerId, id);
    }

    @Operation(summary = "My earnings", description = "Balance and the latest 100 ledger entries, payouts included.")
    @GetMapping("/worker/earnings")
    public EarningsView earnings(@AuthenticationPrincipal UUID workerId) {
        return payments.earnings(workerId);
    }
}
