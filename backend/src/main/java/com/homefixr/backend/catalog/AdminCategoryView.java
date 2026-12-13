package com.homefixr.backend.catalog;

import io.swagger.v3.oas.annotations.media.Schema;

/** A category as admins manage it, including hidden ones. */
public record AdminCategoryView(
        Long id,
        String slug,
        String name,
        @Schema(types = {"string", "null"}) String description,
        @Schema(types = {"string", "null"}) String icon,
        int sortOrder,
        boolean active,
        long serviceCount) {}
