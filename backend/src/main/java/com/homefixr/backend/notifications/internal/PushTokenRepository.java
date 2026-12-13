package com.homefixr.backend.notifications.internal;

import java.util.Collection;
import java.util.List;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;

public interface PushTokenRepository extends JpaRepository<PushToken, String> {

    List<PushToken> findByUserIdIn(Collection<UUID> userIds);
}
