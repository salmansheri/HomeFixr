package com.homefixr.backend.bookings.web;

import com.homefixr.backend.bookings.AdminBookingSummary;
import com.homefixr.backend.bookings.AdminBookingView;
import com.homefixr.backend.bookings.AdminCandidateView;
import com.homefixr.backend.bookings.BookingService;
import com.homefixr.backend.bookings.BookingStatus;
import com.homefixr.backend.common.web.PageResponse;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.util.List;
import java.util.Set;
import java.util.UUID;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

/** Secured by the {@code /api/v1/admin/**} rule (ADMIN only). */
@Tag(name = "Admin: bookings")
@Validated
@RestController
@RequestMapping("/api/v1/admin/bookings")
public class AdminBookingController {

    public record AdminCancelRequest(@NotBlank @Size(max = 300) String reason) {}

    public record ReassignRequest(@NotNull UUID workerId) {}

    private final BookingService bookings;

    AdminBookingController(BookingService bookings) {
        this.bookings = bookings;
    }

    @Operation(summary = "Bookings, newest first", description = "Filter with one or more status values; none means all.")
    @GetMapping
    public PageResponse<AdminBookingSummary> list(
            @RequestParam(required = false) Set<BookingStatus> status,
            @RequestParam(defaultValue = "0") @Min(0) int page,
            @RequestParam(defaultValue = "20") @Min(1) @Max(50) int size) {
        return bookings.adminList(status, page, size);
    }

    @Operation(summary = "A booking with its offers and timeline")
    @GetMapping("/{id}")
    public AdminBookingView get(@PathVariable UUID id) {
        return bookings.adminGet(id);
    }

    @Operation(summary = "Workers who could take the booking", description = "Approved, with the skill and an area covering the address; nearest first.")
    @GetMapping("/{id}/candidates")
    public List<AdminCandidateView> candidates(@PathVariable UUID id) {
        return bookings.adminCandidates(id);
    }

    @Operation(summary = "Cancel a booking", description = "Anything not yet completed or cancelled. The reason is shown to the customer and worker.")
    @PostMapping("/{id}/cancel")
    public AdminBookingView cancel(@AuthenticationPrincipal UUID adminId, @PathVariable UUID id,
                                   @Valid @RequestBody AdminCancelRequest req) {
        return bookings.adminCancel(adminId, id, req.reason());
    }

    @Operation(summary = "Assign or reassign a worker", description = "For bookings that haven't started. The previous worker is told.")
    @PostMapping("/{id}/reassign")
    public AdminBookingView reassign(@AuthenticationPrincipal UUID adminId, @PathVariable UUID id,
                                     @Valid @RequestBody ReassignRequest req) {
        return bookings.reassign(adminId, id, req.workerId());
    }
}
