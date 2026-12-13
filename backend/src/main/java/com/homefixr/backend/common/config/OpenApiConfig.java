package com.homefixr.backend.common.config;

import io.swagger.v3.oas.models.OpenAPI;
import io.swagger.v3.oas.models.Components;
import io.swagger.v3.oas.models.info.Info;
import io.swagger.v3.oas.models.security.SecurityRequirement;
import io.swagger.v3.oas.models.security.SecurityScheme;
import java.util.ArrayList;
import java.util.regex.Pattern;
import org.springdoc.core.customizers.OpenApiCustomizer;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

/** Spec at /v3/api-docs, UI at /swagger-ui.html. The mobile and admin API clients are generated from it. */
@Configuration
public class OpenApiConfig {

    /** Response DTOs by naming convention. Request DTOs keep required-ness from their validation annotations. */
    private static final Pattern RESPONSE_SCHEMA = Pattern.compile(".*(Response|View|Summary)[A-Za-z]*");

    /**
     * Response fields are always present in the JSON (null when empty), so mark them all required;
     * fields that can be null declare it with {@code @Schema(types = {"...", "null"})}. This keeps the
     * generated TypeScript types honest instead of everything being optional.
     */
    @Bean
    OpenApiCustomizer requiredResponseFields() {
        return openApi -> openApi.getComponents().getSchemas().forEach((name, schema) -> {
            if (RESPONSE_SCHEMA.matcher(name).matches() && schema.getProperties() != null) {
                schema.setRequired(new ArrayList<>(schema.getProperties().keySet()));
            }
        });
    }

    @Bean
    OpenAPI homefixrOpenApi(@Value("${spring.application.version:dev}") String version) {
        return new OpenAPI().info(new Info()
                .title("HomeFixr API")
                .version(version)
                .description("Customer, worker and admin API for HomeFixr."))
                .components(new Components().addSecuritySchemes("bearer", new SecurityScheme()
                        .type(SecurityScheme.Type.HTTP).scheme("bearer").bearerFormat("JWT")))
                .addSecurityItem(new SecurityRequirement().addList("bearer"));
    }
}
