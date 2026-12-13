package com.homefixr.backend.users.web;

import io.swagger.v3.oas.annotations.media.Schema;
import com.homefixr.backend.common.error.ApiException;
import com.homefixr.backend.common.error.ErrorCode;
import com.homefixr.backend.common.error.NotFoundException;
import com.homefixr.backend.users.internal.Address;
import com.homefixr.backend.users.internal.AddressRepository;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import jakarta.validation.constraints.DecimalMax;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import java.util.List;
import java.util.UUID;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@Tag(name = "Addresses")
@RestController
@RequestMapping("/api/v1/me/addresses")
public class AddressController {

    static final int MAX_ADDRESSES = 10;

    public record AddressRequest(
            @NotNull Address.Label label,
            @NotBlank @Size(max = 200) String line1,
            @Size(max = 200) String line2,
            @Size(max = 120) String landmark,
            @NotBlank @Size(max = 80) String city,
            @NotBlank @Pattern(regexp = "[1-9]\\d{5}", message = "Enter a valid 6-digit pincode") String pincode,
            @NotNull @DecimalMin("-90") @DecimalMax("90") Double latitude,
            @NotNull @DecimalMin("-180") @DecimalMax("180") Double longitude,
            Boolean makeDefault) {}

    public record AddressResponse(UUID id, Address.Label label, String line1, @Schema(types = {"string", "null"}) String line2,
                                  @Schema(types = {"string", "null"}) String landmark, String city, String pincode, double latitude, double longitude, boolean isDefault) {

        static AddressResponse from(Address a) {
            return new AddressResponse(a.getId(), a.getLabel(), a.getLine1(), a.getLine2(), a.getLandmark(),
                    a.getCity(), a.getPincode(), a.getLatitude(), a.getLongitude(), a.isDefault());
        }
    }

    private final AddressRepository addresses;

    AddressController(AddressRepository addresses) {
        this.addresses = addresses;
    }

    @Operation(summary = "My saved addresses", description = "Default address first.")
    @GetMapping
    @Transactional(readOnly = true)
    public List<AddressResponse> list(@AuthenticationPrincipal UUID userId) {
        return addresses.findByUserIdOrderByIsDefaultDescCreatedAtAsc(userId).stream()
                .map(AddressResponse::from).toList();
    }

    @Operation(summary = "Add an address", description = "The first address becomes the default.")
    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    @Transactional
    public AddressResponse create(@AuthenticationPrincipal UUID userId, @Valid @RequestBody AddressRequest req) {
        long count = addresses.countByUserId(userId);
        if (count >= MAX_ADDRESSES) {
            throw new ApiException(ErrorCode.CONFLICT, "You can save up to %d addresses.".formatted(MAX_ADDRESSES));
        }
        Address address = new Address(userId);
        apply(address, req);
        boolean makeDefault = count == 0 || Boolean.TRUE.equals(req.makeDefault());
        if (makeDefault) {
            addresses.clearDefault(userId);
        }
        address.setDefault(makeDefault);
        return AddressResponse.from(addresses.save(address));
    }

    @Operation(summary = "Update an address")
    @PutMapping("/{id}")
    @Transactional
    public AddressResponse update(@AuthenticationPrincipal UUID userId, @PathVariable UUID id,
                                  @Valid @RequestBody AddressRequest req) {
        if (Boolean.TRUE.equals(req.makeDefault())) {
            addresses.clearDefault(userId);
        }
        Address address = load(userId, id);
        apply(address, req);
        if (Boolean.TRUE.equals(req.makeDefault())) {
            address.setDefault(true);
        }
        return AddressResponse.from(addresses.saveAndFlush(address));
    }

    @Operation(summary = "Make an address the default")
    @PostMapping("/{id}/default")
    @Transactional
    public AddressResponse makeDefault(@AuthenticationPrincipal UUID userId, @PathVariable UUID id) {
        load(userId, id);
        addresses.clearDefault(userId);
        Address address = load(userId, id);
        address.setDefault(true);
        return AddressResponse.from(addresses.saveAndFlush(address));
    }

    @Operation(summary = "Delete an address", description = "If it was the default, the oldest remaining one takes over.")
    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @Transactional
    public void delete(@AuthenticationPrincipal UUID userId, @PathVariable UUID id) {
        Address address = load(userId, id);
        boolean wasDefault = address.isDefault();
        addresses.delete(address);
        addresses.flush();
        if (wasDefault) {
            addresses.findByUserIdOrderByIsDefaultDescCreatedAtAsc(userId).stream().findFirst()
                    .ifPresent(next -> next.setDefault(true));
        }
    }

    private Address load(UUID userId, UUID id) {
        return addresses.findByIdAndUserId(id, userId).orElseThrow(() -> new NotFoundException("Address not found."));
    }

    private static void apply(Address a, AddressRequest r) {
        a.update(r.label(), r.line1().strip(), blankToNull(r.line2()), blankToNull(r.landmark()),
                r.city().strip(), r.pincode(), r.latitude(), r.longitude());
    }

    private static String blankToNull(String s) {
        return s == null || s.isBlank() ? null : s.strip();
    }
}
