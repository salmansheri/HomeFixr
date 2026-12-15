package com.homefixr.backend.common.web;

import com.homefixr.backend.common.security.UserAuthentication;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import java.io.IOException;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

/**
 * Writes every admin change (non-GET under /api/v1/admin) to {@code admin_audit_log}: who, what,
 * and the response status. Runs after Spring Security, so the admin is known. Bodies aren't
 * stored; the path names the record and the module tables hold the result.
 */
@Component
class AuditLogFilter extends OncePerRequestFilter {

    private static final Logger log = LoggerFactory.getLogger(AuditLogFilter.class);

    private final JdbcTemplate jdbc;

    AuditLogFilter(JdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    @Override
    protected boolean shouldNotFilter(HttpServletRequest request) {
        return !request.getRequestURI().startsWith("/api/v1/admin/")
                || "GET".equals(request.getMethod()) || "HEAD".equals(request.getMethod())
                || "OPTIONS".equals(request.getMethod());
    }

    @Override
    protected void doFilterInternal(HttpServletRequest request, HttpServletResponse response, FilterChain chain)
            throws ServletException, IOException {
        try {
            chain.doFilter(request, response);
        } finally {
            if (SecurityContextHolder.getContext().getAuthentication() instanceof UserAuthentication admin
                    && admin.hasRole("ADMIN")) {
                try {
                    String path = request.getRequestURI();
                    jdbc.update("INSERT INTO admin_audit_log (admin_id, method, path, status) VALUES (?, ?, ?, ?)",
                            admin.getPrincipal(), request.getMethod(), path.length() > 300 ? path.substring(0, 300) : path,
                            response.getStatus());
                } catch (RuntimeException e) {
                    log.error("Couldn't write the admin audit log for {} {}", request.getMethod(), request.getRequestURI(), e);
                }
            }
        }
    }
}
