package com.homefixr.backend.support.internal;

import com.homefixr.backend.support.SupportTypes.TicketSource;
import com.homefixr.backend.support.SupportTypes.TicketStatus;
import java.time.Instant;
import java.util.Collection;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;

public interface SupportTicketRepository extends JpaRepository<SupportTicket, UUID> {

    Page<SupportTicket> findByStatusInOrderByCreatedAtDesc(Collection<TicketStatus> statuses, Pageable page);

    Page<SupportTicket> findAllByOrderByCreatedAtDesc(Pageable page);

    List<SupportTicket> findByUserIdOrderByCreatedAtDesc(UUID userId, Pageable page);

    Optional<SupportTicket> findFirstByConversationIdAndStatusNot(UUID conversationId, TicketStatus status);

    long countByStatusNot(TicketStatus status);

    long countBySourceAndCreatedAtAfter(TicketSource source, Instant since);
}
