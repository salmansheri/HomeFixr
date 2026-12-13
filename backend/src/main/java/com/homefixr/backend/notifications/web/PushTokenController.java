package com.homefixr.backend.notifications.web;

import com.homefixr.backend.notifications.PushService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import java.util.UUID;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@Tag(name = "Notifications")
@RestController
@RequestMapping("/api/v1/me/push-token")
public class PushTokenController {

    public record PushTokenRequest(
            @NotBlank @Size(max = 255) String token,
            @NotBlank @Pattern(regexp = "android|ios|web") String platform) {}

    public record RemovePushTokenRequest(@NotBlank @Size(max = 255) String token) {}

    private final PushService push;

    PushTokenController(PushService push) {
        this.push = push;
    }

    @Operation(summary = "Register this device for push notifications", description = "An Expo push token.")
    @PutMapping
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void register(@AuthenticationPrincipal UUID userId, @Valid @RequestBody PushTokenRequest req) {
        push.register(userId, req.token(), req.platform());
    }

    @Operation(summary = "Stop push notifications to this device", description = "Call before signing out.")
    @DeleteMapping
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void remove(@AuthenticationPrincipal UUID userId, @Valid @RequestBody RemovePushTokenRequest req) {
        push.unregister(userId, req.token());
    }
}
