package com.homefixr.backend.catalog.web;

import com.homefixr.backend.catalog.AdminCategoryView;
import com.homefixr.backend.catalog.AdminServiceView;
import com.homefixr.backend.catalog.CategoryService;
import com.homefixr.backend.catalog.PriceUnit;
import com.homefixr.backend.catalog.ServiceCatalog;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import jakarta.validation.constraints.DecimalMax;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Digits;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.math.BigDecimal;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

/** Categories, services and pricing. Secured by the {@code /api/v1/admin/**} rule (ADMIN only). */
@Tag(name = "Admin: catalog")
@RestController
@RequestMapping("/api/v1/admin")
public class AdminCatalogController {

    public record CategoryRequest(
            @NotBlank @Size(max = 100) String name,
            @Size(max = 500) String description,
            @Size(max = 100) String icon,
            @NotNull @Min(0) @Max(9999) Integer sortOrder,
            @NotNull Boolean active) {}

    public record ServiceRequest(
            @NotNull(message = "Choose a category") Long categoryId,
            @NotBlank @Size(max = 120) String name,
            @Size(max = 1000) String description,
            @NotNull @DecimalMin("0") @DecimalMax("100000") @Digits(integer = 6, fraction = 2) BigDecimal basePrice,
            @NotNull PriceUnit priceUnit,
            @NotNull @Min(0) @Max(9999) Integer sortOrder,
            @NotNull Boolean active) {}

    private final CategoryService categories;
    private final ServiceCatalog services;

    AdminCatalogController(CategoryService categories, ServiceCatalog services) {
        this.categories = categories;
        this.services = services;
    }

    @Operation(summary = "All categories, including hidden ones")
    @GetMapping("/categories")
    public List<AdminCategoryView> listCategories() {
        return categories.listAll();
    }

    @Operation(summary = "Add a category", description = "The slug is derived from the name and never changes.")
    @PostMapping("/categories")
    @ResponseStatus(HttpStatus.CREATED)
    public AdminCategoryView createCategory(@Valid @RequestBody CategoryRequest req) {
        return categories.create(toInput(req));
    }

    @Operation(summary = "Update a category")
    @PutMapping("/categories/{id}")
    public AdminCategoryView updateCategory(@PathVariable Long id, @Valid @RequestBody CategoryRequest req) {
        return categories.update(id, toInput(req));
    }

    @Operation(summary = "Delete a category", description = "409 if it has services or workers list it as a skill.")
    @DeleteMapping("/categories/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void deleteCategory(@PathVariable Long id) {
        categories.delete(id);
    }

    @Operation(summary = "All services, including hidden ones")
    @GetMapping("/services")
    public List<AdminServiceView> listServices(@RequestParam(required = false) Long categoryId) {
        return services.listAll(categoryId);
    }

    @Operation(summary = "Add a service", description = "The slug is derived from the name and never changes.")
    @PostMapping("/services")
    @ResponseStatus(HttpStatus.CREATED)
    public AdminServiceView createService(@Valid @RequestBody ServiceRequest req) {
        return services.create(toInput(req));
    }

    @Operation(summary = "Update a service")
    @PutMapping("/services/{id}")
    public AdminServiceView updateService(@PathVariable Long id, @Valid @RequestBody ServiceRequest req) {
        return services.update(id, toInput(req));
    }

    @Operation(summary = "Delete a service", description = "409 once bookings refer to it; hide it instead.")
    @DeleteMapping("/services/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void deleteService(@PathVariable Long id) {
        services.delete(id);
    }

    private static CategoryService.CategoryInput toInput(CategoryRequest r) {
        return new CategoryService.CategoryInput(r.name(), r.description(), r.icon(), r.sortOrder(), r.active());
    }

    private static ServiceCatalog.ServiceInput toInput(ServiceRequest r) {
        return new ServiceCatalog.ServiceInput(r.categoryId(), r.name(), r.description(), r.basePrice(),
                r.priceUnit(), r.sortOrder(), r.active());
    }
}
