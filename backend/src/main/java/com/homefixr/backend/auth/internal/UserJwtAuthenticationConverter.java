package com.homefixr.backend.auth.internal;

import com.homefixr.backend.common.security.UserAuthentication;
import com.homefixr.backend.users.UserAccount;
import com.homefixr.backend.users.UserService;
import com.homefixr.backend.users.UserStatus;
import java.util.UUID;
import org.springframework.core.convert.converter.Converter;
import org.springframework.security.authentication.AbstractAuthenticationToken;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.security.authentication.DisabledException;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.stereotype.Component;

/**
 * Loads roles and status from the database on every request, so role changes (worker approved,
 * admin added) and suspensions apply immediately instead of when the access token expires.
 */
@Component
class UserJwtAuthenticationConverter implements Converter<Jwt, AbstractAuthenticationToken> {

    private final UserService users;

    UserJwtAuthenticationConverter(UserService users) {
        this.users = users;
    }

    @Override
    public AbstractAuthenticationToken convert(Jwt jwt) {
        UUID userId;
        try {
            userId = UUID.fromString(jwt.getSubject());
        } catch (IllegalArgumentException | NullPointerException e) {
            throw new BadCredentialsException("Invalid token subject");
        }
        UserAccount user = users.find(userId).orElseThrow(() -> new BadCredentialsException("Unknown user"));
        if (user.status() != UserStatus.ACTIVE) {
            throw new DisabledException("Account is " + user.status());
        }
        return new UserAuthentication(userId, user.roles().stream()
                .map(r -> new SimpleGrantedAuthority("ROLE_" + r.name()))
                .toList());
    }
}
