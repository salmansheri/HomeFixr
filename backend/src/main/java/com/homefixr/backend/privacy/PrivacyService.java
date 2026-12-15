package com.homefixr.backend.privacy;

import com.homefixr.backend.bookings.BookingService;
import com.homefixr.backend.common.error.ApiException;
import com.homefixr.backend.common.error.ErrorCode;
import com.homefixr.backend.payments.PaymentService;
import com.homefixr.backend.users.Role;
import com.homefixr.backend.users.UserAccount;
import com.homefixr.backend.users.UserService;
import java.util.UUID;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class PrivacyService {

    /** Bump when the terms or privacy notice change; the app asks users to accept again. */
    public static final String CURRENT_CONSENT_VERSION = "2026-12";

    private final UserService users;
    private final BookingService bookings;
    private final PaymentService payments;

    PrivacyService(UserService users, BookingService bookings, PaymentService payments) {
        this.users = users;
        this.bookings = bookings;
        this.payments = payments;
    }

    public void recordConsent(UUID userId, String version) {
        if (!CURRENT_CONSENT_VERSION.equals(version)) {
            throw new ApiException(ErrorCode.BAD_REQUEST, "Accept the current terms (" + CURRENT_CONSENT_VERSION + ").");
        }
        users.recordConsent(userId, version);
    }

    /**
     * Deletes the caller's account, unless something is still open: a booking or job in progress,
     * or money between the worker and HomeFixr. Admins can't delete themselves here.
     */
    @Transactional
    public void deleteAccount(UUID userId) {
        UserAccount me = users.get(userId);
        if (me.has(Role.ADMIN)) {
            throw new ApiException(ErrorCode.FORBIDDEN, "Admin accounts are removed by another admin.");
        }
        if (!bookings.customerBookings(userId, true).isEmpty()) {
            throw new ApiException(ErrorCode.INVALID_STATE, "Finish or cancel your open bookings first.");
        }
        if (me.has(Role.WORKER)) {
            if (!bookings.workerJobs(userId, true).isEmpty()) {
                throw new ApiException(ErrorCode.INVALID_STATE, "Finish or hand back your open jobs first.");
            }
            if (payments.earnings(userId).balance().signum() != 0) {
                throw new ApiException(ErrorCode.INVALID_STATE,
                        "Your earnings aren't settled yet. Ask HomeFixr support to settle them, then delete your account.");
            }
        }
        users.anonymize(userId);
    }
}
