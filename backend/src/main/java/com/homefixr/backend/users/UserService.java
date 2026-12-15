package com.homefixr.backend.users;

import com.homefixr.backend.common.error.NotFoundException;
import com.homefixr.backend.users.internal.AddressRepository;
import com.homefixr.backend.users.internal.User;
import com.homefixr.backend.users.internal.UserRepository;
import java.util.Optional;
import java.util.UUID;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** Public entry point of the users module. */
@Service
public class UserService {

    private final UserRepository users;
    private final AddressRepository addresses;

    private final ApplicationEventPublisher events;

    UserService(UserRepository users, AddressRepository addresses, ApplicationEventPublisher events) {
        this.users = users;
        this.addresses = addresses;
        this.events = events;
    }

    /** One of the user's own saved addresses, or 404. */
    @Transactional(readOnly = true)
    public SavedAddress getAddress(UUID userId, UUID addressId) {
        return addresses.findByIdAndUserId(addressId, userId)
                .map(a -> new SavedAddress(a.getId(), a.getLabel().name(), a.getLine1(), a.getLine2(),
                        a.getLandmark(), a.getCity(), a.getPincode(), a.getLatitude(), a.getLongitude()))
                .orElseThrow(() -> new NotFoundException("Address not found. Choose a saved address."));
    }

    /** Finds the user for a verified phone number, creating a role-less account on first login. */
    @Transactional
    public UserAccount findOrCreateByPhone(String e164Phone) {
        return users.findByPhone(e164Phone)
                .orElseGet(() -> {
                    try {
                        return users.saveAndFlush(new User(e164Phone));
                    } catch (DataIntegrityViolationException raced) {
                        return users.findByPhone(e164Phone).orElseThrow();
                    }
                })
                .toAccount();
    }

    @Transactional(readOnly = true)
    public Optional<UserAccount> find(UUID userId) {
        return users.findById(userId).map(User::toAccount);
    }

    @Transactional(readOnly = true)
    public UserAccount get(UUID userId) {
        return find(userId).orElseThrow(() -> new NotFoundException("User not found."));
    }

    @Transactional
    public UserAccount addRole(UUID userId, Role role) {
        User user = load(userId);
        user.getRoles().add(role);
        return user.toAccount();
    }

    /** Updates the given fields; a {@code null} argument leaves that field unchanged, blank clears email. */
    @Transactional
    public UserAccount updateProfile(UUID userId, String fullName, String email) {
        User user = load(userId);
        if (fullName != null) {
            user.setFullName(fullName.strip());
        }
        if (email != null) {
            user.setEmail(email.isBlank() ? null : email.strip().toLowerCase());
        }
        return user.toAccount();
    }

    @Transactional
    public void recordConsent(UUID userId, String version) {
        load(userId).recordConsent(version);
    }

    /**
     * Removes the user's personal details and saved addresses. Callers check first that nothing is
     * still open (see the privacy module). Publishes {@link UserDeletedEvent} so sessions end.
     */
    @Transactional
    public void anonymize(UUID userId) {
        addresses.deleteAllOfUser(userId);
        load(userId).anonymize();
        events.publishEvent(new UserDeletedEvent(userId));
    }

    private User load(UUID userId) {
        return users.findById(userId).orElseThrow(() -> new NotFoundException("User not found."));
    }
}
