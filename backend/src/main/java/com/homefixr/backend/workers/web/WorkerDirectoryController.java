package com.homefixr.backend.workers.web;

import com.homefixr.backend.workers.NearbyWorkerSummary;
import com.homefixr.backend.workers.PublicWorkerProfileView;
import com.homefixr.backend.workers.WorkerService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.constraints.DecimalMax;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import java.util.List;
import java.util.UUID;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

/** What customers see of workers: the nearby search and public profiles. */
@Tag(name = "Workers")
@Validated
@RestController
@RequestMapping("/api/v1/workers")
public class WorkerDirectoryController {

    private final WorkerService workers;

    WorkerDirectoryController(WorkerService workers) {
        this.workers = workers;
    }

    @Operation(summary = "Workers near a location for a service",
            description = "Approved, available workers who do the service's category and whose service area covers the point. Nearest first.")
    @GetMapping("/nearby")
    public List<NearbyWorkerSummary> nearby(
            @AuthenticationPrincipal UUID userId,
            @RequestParam Long serviceId,
            @RequestParam @DecimalMin("-90") @DecimalMax("90") double lat,
            @RequestParam @DecimalMin("-180") @DecimalMax("180") double lng,
            @RequestParam(defaultValue = "30") @Min(1) @Max(50) int limit) {
        return workers.nearby(serviceId, lat, lng, userId, limit);
    }

    @Operation(summary = "A worker's public profile", description = "404 unless the worker is approved and active.")
    @GetMapping("/{workerId}")
    public PublicWorkerProfileView get(@PathVariable UUID workerId) {
        return workers.publicProfile(workerId);
    }
}
