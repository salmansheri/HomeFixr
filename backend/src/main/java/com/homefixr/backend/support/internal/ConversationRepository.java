package com.homefixr.backend.support.internal;

import java.time.Instant;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;

public interface ConversationRepository extends JpaRepository<Conversation, UUID> {

    Optional<Conversation> findFirstByUserIdOrderByLastMessageAtDesc(UUID userId);

    long countByCreatedAtAfter(Instant since);
}
