package com.homefixr.backend.catalog.web;

import com.homefixr.backend.catalog.CategoryService;
import com.homefixr.backend.catalog.CategorySummary;
import com.homefixr.backend.catalog.ServiceCatalog;
import com.homefixr.backend.catalog.ServiceSummary;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.security.SecurityRequirements;
import io.swagger.v3.oas.annotations.tags.Tag;
import java.util.List;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@Tag(name = "Catalog")
@RestController
@RequestMapping("/api/v1/categories")
public class CategoryController {

    private final CategoryService categories;
    private final ServiceCatalog services;

    CategoryController(CategoryService categories, ServiceCatalog services) {
        this.categories = categories;
        this.services = services;
    }

    @Operation(summary = "Active service categories")
    @SecurityRequirements
    @GetMapping
    public List<CategorySummary> list() {
        return categories.active();
    }

    @Operation(summary = "Active services in a category", description = "404 if the category is hidden.")
    @SecurityRequirements
    @GetMapping("/{categoryId}/services")
    public List<ServiceSummary> services(@PathVariable Long categoryId) {
        return services.activeInCategory(categoryId);
    }
}
