package com.homefixr.backend.bookings.web;

import com.homefixr.backend.bookings.BookingService;
import com.homefixr.backend.bookings.BookingStatus;
import com.homefixr.backend.bookings.BookingSummary;
import com.homefixr.backend.bookings.BookingView;
import com.homefixr.backend.bookings.OfferView;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.media.Schema;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotNull;
import java.util.List;
import java.util.UUID;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@Tag(name = "Worker jobs")
@RestController
@RequestMapping("/api/v1/worker")
public class WorkerJobController {

    public record JobStatusRequest(
            @NotNull @Schema(allowableValues = {"ON_THE_WAY", "IN_PROGRESS", "COMPLETED"}) BookingStatus status) {}

    private final BookingService bookings;

    WorkerJobController(BookingService bookings) {
        this.bookings = bookings;
    }

    @Operation(summary = "My open job offers", description = "Soonest to expire first.")
    @GetMapping("/offers")
    public List<OfferView> offers(@AuthenticationPrincipal UUID workerId) {
        return bookings.openOffers(workerId);
    }

    @Operation(summary = "Accept a job offer",
            description = "First accept wins. 409 BOOKING_TAKEN if someone was faster, OFFER_EXPIRED if the offer ran out or the customer cancelled.")
    @PostMapping("/offers/{bookingId}/accept")
    public BookingView accept(@AuthenticationPrincipal UUID workerId, @PathVariable UUID bookingId) {
        return bookings.accept(workerId, bookingId);
    }

    @Operation(summary = "Decline a job offer")
    @PostMapping("/offers/{bookingId}/decline")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void decline(@AuthenticationPrincipal UUID workerId, @PathVariable UUID bookingId) {
        bookings.decline(workerId, bookingId);
    }

    @Operation(summary = "My jobs", description = "active=true: accepted and in progress; false: the last 50 finished ones.")
    @GetMapping("/jobs")
    public List<BookingSummary> jobs(@AuthenticationPrincipal UUID workerId,
                                     @RequestParam(defaultValue = "true") boolean active) {
        return bookings.workerJobs(workerId, active);
    }

    @Operation(summary = "Move a job on", description = "ON_THE_WAY, then IN_PROGRESS, then COMPLETED. Repeating the current status is a no-op.")
    @PostMapping("/jobs/{bookingId}/status")
    public BookingView advance(@AuthenticationPrincipal UUID workerId, @PathVariable UUID bookingId,
                               @Valid @RequestBody JobStatusRequest req) {
        return bookings.advance(workerId, bookingId, req.status());
    }
}
