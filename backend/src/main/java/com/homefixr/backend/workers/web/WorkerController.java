package com.homefixr.backend.workers.web;

import com.homefixr.backend.workers.WorkerProfileView;
import com.homefixr.backend.workers.WorkerService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import jakarta.validation.constraints.DecimalMax;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.util.List;
import java.util.Set;
import java.util.UUID;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@Tag(name = "Workers")
@RestController
@RequestMapping("/api/v1/workers/me")
public class WorkerController {

    public record WorkerRegistrationRequest(
            @NotBlank @Size(min = 2, max = 120, message = "Name must be 2 to 120 characters") String fullName,
            @Size(max = 500) String bio,
            @NotNull @Min(0) @Max(60) Integer experienceYears,
            @NotEmpty(message = "Choose at least one skill") @Size(max = 3) Set<Long> categoryIds,
            @NotNull @DecimalMin("-90") @DecimalMax("90") Double baseLatitude,
            @NotNull @DecimalMin("-180") @DecimalMax("180") Double baseLongitude,
            @NotNull @Min(1) @Max(50) Integer serviceRadiusKm,
            UUID profilePhotoId,
            @NotNull(message = "Upload your ID document") UUID idDocumentId,
            @Size(max = 6, message = "Up to 6 work photos") List<UUID> photoIds) {}

    public record AvailabilityRequest(@NotNull Boolean available) {}

    private final WorkerService workers;

    WorkerController(WorkerService workers) {
        this.workers = workers;
    }

    @Operation(summary = "My worker profile", description = "404 until the user has registered as a worker.")
    @GetMapping
    public WorkerProfileView mine(@AuthenticationPrincipal UUID userId) {
        return workers.getMine(userId);
    }

    @Operation(summary = "Register or update my worker profile",
            description = "New and rejected profiles go to admin review (PENDING). Changing the ID document of an approved profile sends it back to review.")
    @PutMapping
    public WorkerProfileView register(@AuthenticationPrincipal UUID userId,
                                      @Valid @RequestBody WorkerRegistrationRequest req) {
        return workers.register(userId, new WorkerService.Registration(req.fullName(), req.bio(),
                req.experienceYears(), req.categoryIds(), req.baseLatitude(), req.baseLongitude(),
                req.serviceRadiusKm(), req.profilePhotoId(), req.idDocumentId(),
                req.photoIds() == null ? List.of() : req.photoIds()));
    }

    @Operation(summary = "Go online or offline", description = "Only approved workers can go online (409 otherwise).")
    @PutMapping("/availability")
    public WorkerProfileView setAvailability(@AuthenticationPrincipal UUID userId,
                                             @Valid @RequestBody AvailabilityRequest req) {
        return workers.setAvailability(userId, req.available());
    }
}
