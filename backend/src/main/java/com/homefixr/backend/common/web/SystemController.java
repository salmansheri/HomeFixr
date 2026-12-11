package com.homefixr.backend.common.web;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import java.time.Instant;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.health.actuate.endpoint.HealthEndpoint;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@Tag(name = "System")
@RestController
@RequestMapping("/api/v1/system")
public class SystemController {

    public record HealthResponse(String status, String version, Instant serverTime) {}

    private final HealthEndpoint healthEndpoint;
    private final String version;

    SystemController(HealthEndpoint healthEndpoint, @Value("${spring.application.version:dev}") String version) {
        this.healthEndpoint = healthEndpoint;
        this.version = version;
    }

    @Operation(summary = "Service health", description = "Aggregated health (database, Redis, …). Used by the apps on start-up.")
    @GetMapping("/health")
    public HealthResponse health() {
        return new HealthResponse(healthEndpoint.health().getStatus().getCode(), version, Instant.now());
    }
}
