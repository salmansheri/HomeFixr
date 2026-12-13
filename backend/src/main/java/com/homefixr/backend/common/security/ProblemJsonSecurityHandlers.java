package com.homefixr.backend.common.security;

import com.homefixr.backend.common.error.ErrorCode;
import jakarta.servlet.http.HttpServletResponse;
import java.io.IOException;
import org.springframework.http.MediaType;
import org.springframework.security.authentication.DisabledException;
import org.springframework.security.web.AuthenticationEntryPoint;
import org.springframework.security.web.access.AccessDeniedHandler;

/** 401/403 from the security filter chain, in the same problem+json shape as GlobalExceptionHandler. */
public final class ProblemJsonSecurityHandlers {

    private ProblemJsonSecurityHandlers() {}

    public static AuthenticationEntryPoint entryPoint() {
        return (request, response, ex) -> {
            if (ex instanceof DisabledException || ex.getCause() instanceof DisabledException) {
                write(response, ErrorCode.ACCOUNT_SUSPENDED, "This account is suspended.");
            } else {
                write(response, ErrorCode.UNAUTHORIZED, "Sign in to continue.");
            }
        };
    }

    public static AccessDeniedHandler accessDeniedHandler() {
        return (request, response, ex) ->
                write(response, ErrorCode.FORBIDDEN, "You don't have access to this.");
    }

    private static void write(HttpServletResponse response, ErrorCode code, String detail) throws IOException {
        int status = code.status().value();
        response.setStatus(status);
        response.setContentType(MediaType.APPLICATION_PROBLEM_JSON_VALUE);
        String type = "https://homefixr.app/errors/" + code.name().toLowerCase().replace('_', '-');
        response.getWriter().write("{\"type\":\"" + type + "\",\"title\":\"" + code.status().getReasonPhrase()
                + "\",\"status\":" + status + ",\"detail\":\"" + detail + "\",\"code\":\"" + code.name() + "\"}");
    }
}
