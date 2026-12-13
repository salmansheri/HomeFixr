package com.homefixr.backend.users;

import java.util.Set;
import java.util.UUID;

/** Read-only view of a user, shared with other modules. */
public record UserAccount(UUID id, String phone, String fullName, String email, UserStatus status, Set<Role> roles) {

    public boolean has(Role role) {
        return roles.contains(role);
    }
}
