package com.homefixr.backend.catalog;

import io.swagger.v3.oas.annotations.media.Schema;
public record CategorySummary(Long id, String slug, String name, @Schema(types = {"string", "null"}) String icon) {}
