package com.homefixr.backend.bookings.web;

import com.homefixr.backend.bookings.BookingService;
import com.homefixr.backend.bookings.BookingSlots;
import com.homefixr.backend.bookings.BookingSummary;
import com.homefixr.backend.bookings.BookingView;
import com.homefixr.backend.bookings.ReviewView;
import com.homefixr.backend.bookings.SlotView;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.time.Instant;
import java.util.List;
import java.util.UUID;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@Tag(name = "Bookings")
@Validated
@RestController
@RequestMapping("/api/v1")
public class BookingController {

    public record CreateBookingRequest(
            @NotNull(message = "Choose a service") Long serviceId,
            @NotNull(message = "Choose an address") UUID addressId,
            Instant scheduledFor,
            @Size(max = 500, message = "Keep the note under 500 characters") String note) {}

    public record CancelRequest(@Size(max = 300) String reason) {}

    public record ReviewRequest(
            @Min(value = 1, message = "Pick 1 to 5 stars") @Max(value = 5, message = "Pick 1 to 5 stars") int stars,
            @Size(max = 500, message = "Keep the review under 500 characters") String comment) {}

    private final BookingService bookings;
    private final BookingSlots slots;

    BookingController(BookingService bookings, BookingSlots slots) {
        this.bookings = bookings;
        this.slots = slots;
    }

    @Operation(summary = "Bookable time slots", description = "Slot starts in the launch town's time zone, soonest first.")
    @GetMapping("/booking-slots")
    public List<SlotView> slots() {
        return slots.available();
    }

    @Operation(summary = "Book a service",
            description = "Leave scheduledFor empty for as soon as possible. 409 NO_WORKERS_NEARBY if no one is online near the address for an ASAP booking.")
    @PostMapping("/bookings")
    @ResponseStatus(HttpStatus.CREATED)
    public BookingView create(@AuthenticationPrincipal UUID userId, @Valid @RequestBody CreateBookingRequest req) {
        return bookings.create(userId, new BookingService.NewBooking(req.serviceId(), req.addressId(),
                req.scheduledFor(), req.note()));
    }

    @Operation(summary = "My bookings as a customer", description = "active=true: open bookings; false: the last 50 finished ones.")
    @GetMapping("/bookings")
    public List<BookingSummary> mine(@AuthenticationPrincipal UUID userId,
                                     @RequestParam(defaultValue = "true") boolean active) {
        return bookings.customerBookings(userId, active);
    }

    @Operation(summary = "A booking", description = "For its customer or assigned worker; 404 for anyone else.")
    @GetMapping("/bookings/{id}")
    public BookingView get(@AuthenticationPrincipal UUID userId, @PathVariable UUID id) {
        return bookings.get(userId, id);
    }

    @Operation(summary = "Cancel a booking",
            description = "Customers until the job starts; the assigned worker until the job starts, with a reason.")
    @PostMapping("/bookings/{id}/cancel")
    public BookingView cancel(@AuthenticationPrincipal UUID userId, @PathVariable UUID id,
                              @Valid @RequestBody(required = false) CancelRequest req) {
        return bookings.cancel(userId, id, req == null ? null : req.reason());
    }

    @Operation(summary = "Review a completed booking",
            description = "Customer only, once per booking. 409 INVALID_STATE before completion, CONFLICT if already reviewed.")
    @PostMapping("/bookings/{id}/review")
    public BookingView review(@AuthenticationPrincipal UUID userId, @PathVariable UUID id,
                              @Valid @RequestBody ReviewRequest req) {
        return bookings.review(userId, id, req.stars(), req.comment());
    }

    @Operation(summary = "A worker's latest reviews", description = "Newest first.")
    @GetMapping("/workers/{workerId}/reviews")
    public List<ReviewView> reviews(@PathVariable UUID workerId,
                                    @RequestParam(defaultValue = "20") @Min(1) @Max(50) int limit) {
        return bookings.reviewsOf(workerId, limit);
    }
}
