package com.homefixr.backend.common.web;

import com.homefixr.backend.common.security.UserAuthentication;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import java.io.IOException;
import java.time.Duration;
import org.springframework.data.redis.core.StringRedisTemplate;
import org.springframework.http.MediaType;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

/**
 * A ceiling on API calls per minute: per user when signed in, per client IP otherwise. Generous on
 * purpose (the app polls while the WebSocket is down); it stops runaway clients and scraping, not
 * normal use. OTP and chatbot have their own tighter limits.
 * shortcut: fixed one-minute window in Redis, so a burst can straddle two windows; use a sliding window if that matters.
 */
@Component
class ApiRateLimitFilter extends OncePerRequestFilter {

    static final int SIGNED_IN_PER_MINUTE = 240;
    static final int ANONYMOUS_PER_MINUTE = 60;

    private final StringRedisTemplate redis;

    ApiRateLimitFilter(StringRedisTemplate redis) {
        this.redis = redis;
    }

    @Override
    protected boolean shouldNotFilter(HttpServletRequest request) {
        return !request.getRequestURI().startsWith("/api/")
                || request.getRequestURI().startsWith("/api/v1/payments/razorpay/"); // Razorpay's own retries
    }

    @Override
    protected void doFilterInternal(HttpServletRequest request, HttpServletResponse response, FilterChain chain)
            throws ServletException, IOException {
        boolean signedIn = SecurityContextHolder.getContext().getAuthentication() instanceof UserAuthentication;
        String who = signedIn
                ? "u:" + ((UserAuthentication) SecurityContextHolder.getContext().getAuthentication()).getPrincipal()
                : "ip:" + request.getRemoteAddr();
        String key = "api:rate:" + who + ":" + (System.currentTimeMillis() / 60_000);
        Long n;
        try {
            n = redis.opsForValue().increment(key);
            if (n != null && n == 1) {
                redis.expire(key, Duration.ofMinutes(2));
            }
        } catch (RuntimeException e) {
            n = null; // Redis down: don't take the API down with it
        }
        if (n != null && n > (signedIn ? SIGNED_IN_PER_MINUTE : ANONYMOUS_PER_MINUTE)) {
            response.setStatus(429);
            response.setHeader("Retry-After", "60");
            response.setContentType(MediaType.APPLICATION_PROBLEM_JSON_VALUE);
            response.getWriter().write("""
                    {"type":"about:blank","title":"Too Many Requests","status":429,\
                    "detail":"Too many requests. Wait a minute and try again.","code":"RATE_LIMITED"}""");
            return;
        }
        chain.doFilter(request, response);
    }
}
