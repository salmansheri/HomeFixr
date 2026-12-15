package com.homefixr.backend.auth.internal;

import com.homefixr.backend.users.UserDeletedEvent;
import java.time.Instant;
import org.springframework.context.event.EventListener;
import org.springframework.stereotype.Component;

/** Ends every session of a deleted account (in the deleting transaction). Access tokens already fail: status is DELETED. */
@Component
class AccountDeletionListener {

    private final RefreshTokenRepository refreshTokens;

    AccountDeletionListener(RefreshTokenRepository refreshTokens) {
        this.refreshTokens = refreshTokens;
    }

    @EventListener
    void on(UserDeletedEvent e) {
        refreshTokens.revokeAllForUser(e.userId(), Instant.now());
    }
}
