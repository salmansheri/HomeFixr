package com.homefixr.backend.workers.web;

import com.homefixr.backend.common.web.PageResponse;
import com.homefixr.backend.workers.VerificationStatus;
import com.homefixr.backend.workers.WorkerProfileView;
import com.homefixr.backend.workers.WorkerService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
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

/** Worker verification queue. Secured by the {@code /api/v1/admin/**} rule (ADMIN only). */
@Tag(name = "Admin: workers")
@Validated
@RestController
@RequestMapping("/api/v1/admin/workers")
public class AdminWorkerController {

    public record RejectRequest(@NotBlank @Size(max = 300) String reason) {}

    private final WorkerService workers;

    AdminWorkerController(WorkerService workers) {
        this.workers = workers;
    }

    @Operation(summary = "Workers by verification status", description = "Pending: oldest first. Others: most recently reviewed first.")
    @GetMapping
    public PageResponse<WorkerProfileView> list(
            @RequestParam(defaultValue = "PENDING") VerificationStatus status,
            @RequestParam(defaultValue = "0") @Min(0) int page,
            @RequestParam(defaultValue = "20") @Min(1) @Max(50) int size) {
        return PageResponse.of(workers.listByStatus(status, page, size), w -> w);
    }

    @Operation(summary = "A worker's registration")
    @GetMapping("/{workerId}")
    public WorkerProfileView get(@PathVariable UUID workerId) {
        return workers.get(workerId);
    }

    @Operation(summary = "Approve a pending worker")
    @PostMapping("/{workerId}/approve")
    public WorkerProfileView approve(@AuthenticationPrincipal UUID adminId, @PathVariable UUID workerId) {
        return workers.approve(workerId, adminId);
    }

    @Operation(summary = "Reject a worker", description = "The reason is shown to the worker.")
    @PostMapping("/{workerId}/reject")
    public WorkerProfileView reject(@AuthenticationPrincipal UUID adminId, @PathVariable UUID workerId,
                                    @Valid @RequestBody RejectRequest req) {
        return workers.reject(workerId, adminId, req.reason());
    }
}
