package com.homefixr.backend.privacy.web;

import com.homefixr.backend.privacy.PrivacyService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import java.util.Map;
import java.util.UUID;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@Tag(name = "Privacy")
@RestController
@RequestMapping("/api/v1/me")
public class PrivacyController {

    record ConsentRequest(@NotBlank String version) {}

    private final PrivacyService privacy;

    PrivacyController(PrivacyService privacy) {
        this.privacy = privacy;
    }

    @Operation(summary = "Current terms version", description = "The version to send to POST /me/consent.")
    @GetMapping("/consent")
    public Map<String, String> consentVersion() {
        return Map.of("version", PrivacyService.CURRENT_CONSENT_VERSION);
    }

    @Operation(summary = "Accept the terms and privacy notice", description = "400 unless version is the current one.")
    @PostMapping("/consent")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void consent(@AuthenticationPrincipal UUID userId, @Valid @RequestBody ConsentRequest req) {
        privacy.recordConsent(userId, req.version());
    }

    @Operation(summary = "Delete my account",
            description = "Removes name, email, phone and saved addresses and signs out everywhere. Past bookings and payments are kept without personal details. 409 INVALID_STATE while a booking or job is open or earnings aren't settled.")
    @DeleteMapping
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(@AuthenticationPrincipal UUID userId) {
        privacy.deleteAccount(userId);
    }
}
