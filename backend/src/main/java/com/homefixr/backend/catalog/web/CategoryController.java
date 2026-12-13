package com.homefixr.backend.catalog.web;

import com.homefixr.backend.catalog.CategoryService;
import com.homefixr.backend.catalog.CategorySummary;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.security.SecurityRequirements;
import io.swagger.v3.oas.annotations.tags.Tag;
import java.util.List;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@Tag(name = "Catalog")
@RestController
@RequestMapping("/api/v1/categories")
public class CategoryController {

    private final CategoryService categories;

    CategoryController(CategoryService categories) {
        this.categories = categories;
    }

    @Operation(summary = "Active service categories")
    @SecurityRequirements
    @GetMapping
    public List<CategorySummary> list() {
        return categories.active();
    }
}
