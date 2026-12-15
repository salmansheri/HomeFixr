package com.homefixr.backend.common.config;

import java.util.List;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import com.homefixr.backend.common.security.ProblemJsonSecurityHandlers;
import org.springframework.core.convert.converter.Converter;
import org.springframework.http.HttpMethod;
import org.springframework.security.authentication.AbstractAuthenticationToken;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.security.config.Customizer;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.web.cors.CorsConfiguration;
import org.springframework.web.cors.CorsConfigurationSource;
import org.springframework.web.cors.UrlBasedCorsConfigurationSource;

/**
 * Stateless API security: Bearer JWT access tokens (issued by the auth module). Public endpoints are
 * listed here; {@code /api/v1/admin/**} needs ADMIN; everything else needs a signed-in user.
 */
@Configuration
public class SecurityConfig {

    @Bean
    SecurityFilterChain apiSecurity(
            HttpSecurity http, Converter<Jwt, AbstractAuthenticationToken> jwtAuthenticationConverter) throws Exception {
        return http
                .csrf(csrf -> csrf.disable())
                .cors(Customizer.withDefaults())
                .sessionManagement(s -> s.sessionCreationPolicy(SessionCreationPolicy.STATELESS))
                .authorizeHttpRequests(auth -> auth
                        .requestMatchers(
                                "/api/v1/system/**",
                                "/api/v1/auth/**",
                                "/ws/v1/events", // authenticates with its first message (RealtimeHub)
                                "/api/v1/payments/razorpay/**", // Razorpay callback and webhook: HMAC-signed
                                "/api/v1/payments/stub/**", // test checkout page, only without Razorpay keys
                                "/actuator/health/**",
                                "/v3/api-docs/**",
                                "/swagger-ui.html",
                                "/swagger-ui/**",
                                "/error")
                        .permitAll()
                        .requestMatchers(HttpMethod.GET, "/api/v1/categories", "/api/v1/categories/**", "/api/v1/services",
                                "/api/v1/services/**", "/api/v1/support/faqs").permitAll()
                        .requestMatchers("/api/v1/admin/**").hasRole("ADMIN")
                        .anyRequest().authenticated())
                .oauth2ResourceServer(o -> o
                        .jwt(jwt -> jwt.jwtAuthenticationConverter(jwtAuthenticationConverter))
                        .authenticationEntryPoint(ProblemJsonSecurityHandlers.entryPoint())
                        .accessDeniedHandler(ProblemJsonSecurityHandlers.accessDeniedHandler()))
                .exceptionHandling(e -> e
                        .authenticationEntryPoint(ProblemJsonSecurityHandlers.entryPoint())
                        .accessDeniedHandler(ProblemJsonSecurityHandlers.accessDeniedHandler()))
                .httpBasic(b -> b.disable())
                .formLogin(f -> f.disable())
                .build();
    }

    /** Browser clients only (Expo web, admin panel). Native apps don't send Origin and aren't affected. */
    @Bean
    CorsConfigurationSource corsConfigurationSource(@Value("${homefixr.cors.allowed-origins}") List<String> origins) {
        CorsConfiguration cors = new CorsConfiguration();
        cors.setAllowedOrigins(origins);
        cors.setAllowedMethods(List.of("GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"));
        cors.setAllowedHeaders(List.of("Authorization", "Content-Type"));
        cors.setMaxAge(3600L);
        UrlBasedCorsConfigurationSource source = new UrlBasedCorsConfigurationSource();
        source.registerCorsConfiguration("/api/**", cors);
        return source;
    }
}
