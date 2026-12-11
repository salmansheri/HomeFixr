package com.homefixr.backend.common.config;

import io.swagger.v3.oas.models.OpenAPI;
import io.swagger.v3.oas.models.info.Info;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

/** Spec at /v3/api-docs, UI at /swagger-ui.html. The mobile and admin API clients are generated from it. */
@Configuration
public class OpenApiConfig {

    @Bean
    OpenAPI homefixrOpenApi(@Value("${spring.application.version:dev}") String version) {
        return new OpenAPI().info(new Info()
                .title("HomeFixr API")
                .version(version)
                .description("Customer, worker and admin API for HomeFixr."));
    }
}
