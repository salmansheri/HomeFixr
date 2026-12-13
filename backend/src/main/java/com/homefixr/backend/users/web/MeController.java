package com.homefixr.backend.users.web;

import com.homefixr.backend.common.error.ApiException;
import com.homefixr.backend.common.error.ErrorCode;
import com.homefixr.backend.users.Role;
import com.homefixr.backend.users.UserResponse;
import com.homefixr.backend.users.UserService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.util.UUID;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@Tag(name = "Me")
@RestController
@RequestMapping("/api/v1/me")
public class MeController {

    /** Omitted fields stay unchanged. An empty email clears it. */
    public record UpdateMeRequest(
            @Size(min = 2, max = 120, message = "Name must be 2 to 120 characters") String fullName,
            @Email(message = "Enter a valid email") @Size(max = 254) String email) {}

    public record AddRoleRequest(@NotNull Role role) {}

    private final UserService users;

    MeController(UserService users) {
        this.users = users;
    }

    @Operation(summary = "The signed-in user")
    @GetMapping
    public UserResponse me(@AuthenticationPrincipal UUID userId) {
        return UserResponse.from(users.get(userId));
    }

    @Operation(summary = "Update my profile")
    @PatchMapping
    public UserResponse update(@AuthenticationPrincipal UUID userId, @Valid @RequestBody UpdateMeRequest req) {
        return UserResponse.from(users.updateProfile(userId, req.fullName(), req.email()));
    }

    @Operation(summary = "Add a role to my account",
            description = "Only CUSTOMER can be self-assigned. WORKER comes from worker registration; ADMIN is granted by HomeFixr.")
    @PostMapping("/roles")
    public UserResponse addRole(@AuthenticationPrincipal UUID userId, @Valid @RequestBody AddRoleRequest req) {
        if (req.role() != Role.CUSTOMER) {
            throw new ApiException(ErrorCode.FORBIDDEN, "This role can't be self-assigned.");
        }
        return UserResponse.from(users.addRole(userId, Role.CUSTOMER));
    }
}
