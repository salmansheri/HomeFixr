package com.homefixr.backend.catalog.web;

import com.homefixr.backend.catalog.ServiceCatalog;
import com.homefixr.backend.catalog.ServiceSummary;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.security.SecurityRequirements;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import java.util.List;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@Tag(name = "Catalog")
@Validated
@RestController
@RequestMapping("/api/v1/services")
public class ServiceController {

    private final ServiceCatalog services;

    ServiceController(ServiceCatalog services) {
        this.services = services;
    }

    @Operation(summary = "Search services", description = "Matches service name, description and category name.")
    @SecurityRequirements
    @GetMapping
    public List<ServiceSummary> search(@RequestParam @NotBlank @Size(max = 60) String q) {
        return services.search(q);
    }

    @Operation(summary = "A service", description = "404 if the service or its category is hidden.")
    @SecurityRequirements
    @GetMapping("/{serviceId}")
    public ServiceSummary get(@PathVariable Long serviceId) {
        return services.getActive(serviceId);
    }
}
