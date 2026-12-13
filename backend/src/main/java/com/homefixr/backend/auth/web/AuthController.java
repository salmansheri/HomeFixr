package com.homefixr.backend.auth.web;

import com.homefixr.backend.auth.PhoneNumbers;
import com.homefixr.backend.auth.internal.OtpService;
import com.homefixr.backend.auth.internal.TokenService;
import com.homefixr.backend.users.UserResponse;
import com.homefixr.backend.users.UserService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import java.time.Instant;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@Tag(name = "Auth")
@RestController
@RequestMapping("/api/v1/auth")
public class AuthController {

    public record OtpRequest(@NotBlank String phone) {}

    public record OtpChallengeResponse(String phone, long expiresInSeconds, long resendInSeconds) {}

    public record OtpVerifyRequest(
            @NotBlank String phone,
            @NotBlank @Pattern(regexp = "\\d{6}", message = "Enter the 6-digit code") String code) {}

    public record RefreshRequest(@NotBlank String refreshToken) {}

    public record AuthResponse(String accessToken, Instant accessTokenExpiresAt, String refreshToken,
                               Instant refreshTokenExpiresAt, UserResponse user) {

        static AuthResponse from(TokenService.Tokens t) {
            return new AuthResponse(t.accessToken(), t.accessTokenExpiresAt(), t.refreshToken(),
                    t.refreshTokenExpiresAt(), UserResponse.from(t.user()));
        }
    }

    private final OtpService otp;
    private final TokenService tokens;
    private final UserService users;

    AuthController(OtpService otp, TokenService tokens, UserService users) {
        this.otp = otp;
        this.tokens = tokens;
        this.users = users;
    }

    @Operation(summary = "Send a login code", description = "Sends a 6-digit code to an Indian mobile number.")
    @PostMapping("/otp/request")
    @ResponseStatus(HttpStatus.ACCEPTED)
    public OtpChallengeResponse requestOtp(@Valid @RequestBody OtpRequest req) {
        String phone = PhoneNumbers.normalizeIndian(req.phone());
        OtpService.Challenge c = otp.request(phone);
        return new OtpChallengeResponse(phone, c.expiresInSeconds(), c.resendInSeconds());
    }

    @Operation(summary = "Verify a login code", description = "Signs in, creating the account on first login.")
    @PostMapping("/otp/verify")
    public AuthResponse verifyOtp(@Valid @RequestBody OtpVerifyRequest req) {
        String phone = PhoneNumbers.normalizeIndian(req.phone());
        otp.verify(phone, req.code());
        return AuthResponse.from(tokens.issue(users.findOrCreateByPhone(phone)));
    }

    @Operation(summary = "Refresh tokens", description = "Rotates the refresh token; each one works once.")
    @PostMapping("/refresh")
    public AuthResponse refresh(@Valid @RequestBody RefreshRequest req) {
        return AuthResponse.from(tokens.refresh(req.refreshToken()));
    }

    @Operation(summary = "Sign out", description = "Revokes the given refresh token.")
    @PostMapping("/logout")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void logout(@Valid @RequestBody RefreshRequest req) {
        tokens.revoke(req.refreshToken());
    }
}
