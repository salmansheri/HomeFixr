package com.homefixr.backend.notifications;

import com.homefixr.backend.notifications.internal.PushSender;
import com.homefixr.backend.notifications.internal.PushToken;
import com.homefixr.backend.notifications.internal.PushTokenRepository;
import java.util.Collection;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** Device registration and push delivery. */
@Service
public class PushService {

    private final PushTokenRepository tokens;
    private final PushSender sender;

    PushService(PushTokenRepository tokens, PushSender sender) {
        this.tokens = tokens;
        this.sender = sender;
    }

    @Transactional
    public void register(UUID userId, String token, String platform) {
        tokens.findById(token).ifPresentOrElse(
                t -> t.assign(userId, platform),
                () -> tokens.save(new PushToken(token, userId, platform)));
    }

    /** Only the token's current owner can remove it (sign-out). */
    @Transactional
    public void unregister(UUID userId, String token) {
        tokens.findById(token).filter(t -> t.getUserId().equals(userId)).ifPresent(tokens::delete);
    }

    /** Sends to every device of the given users and forgets tokens the provider rejects. */
    @Transactional
    public void send(Collection<UUID> userIds, String title, String body, Map<String, String> data) {
        if (userIds.isEmpty()) {
            return;
        }
        List<PushSender.Push> pushes = tokens.findByUserIdIn(userIds).stream()
                .map(t -> new PushSender.Push(t.getToken(), title, body, data))
                .toList();
        if (!pushes.isEmpty()) {
            sender.send(pushes).forEach(tokens::deleteById);
        }
    }
}
