package com.homefixr.backend.users;

import io.swagger.v3.oas.annotations.media.Schema;
import java.util.Set;
import java.util.UUID;

/** The signed-in user as returned by the API. {@code roles} is empty until the user picks one. */
public record UserResponse(UUID id, String phone, @Schema(types = {"string", "null"}) String fullName, @Schema(types = {"string", "null"}) String email, Set<Role> roles) {

    public static UserResponse from(UserAccount a) {
        return new UserResponse(a.id(), a.phone(), a.fullName(), a.email(), a.roles());
    }
}
