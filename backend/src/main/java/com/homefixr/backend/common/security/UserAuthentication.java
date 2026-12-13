package com.homefixr.backend.common.security;

import java.util.Collection;
import java.util.UUID;
import org.springframework.security.authentication.AbstractAuthenticationToken;
import org.springframework.security.core.GrantedAuthority;

/**
 * Authenticated API caller. The principal is the user's id, so controllers can take
 * {@code @AuthenticationPrincipal UUID userId}. Authorities are {@code ROLE_<ROLE>}.
 */
public class UserAuthentication extends AbstractAuthenticationToken {

    private final UUID userId;

    public UserAuthentication(UUID userId, Collection<? extends GrantedAuthority> authorities) {
        super(authorities);
        this.userId = userId;
        setAuthenticated(true);
    }

    @Override
    public UUID getPrincipal() {
        return userId;
    }

    @Override
    public Object getCredentials() {
        return null;
    }

    public boolean hasRole(String role) {
        return getAuthorities().stream().anyMatch(a -> a.getAuthority().equals("ROLE_" + role));
    }
}
