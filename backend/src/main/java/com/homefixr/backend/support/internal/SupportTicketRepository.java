package com.homefixr.backend.support.internal;

import com.homefixr.backend.support.SupportTypes.TicketStatus;
import java.util.Collection;
import java.util.List;
import java.util.UUID;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;

public interface SupportTicketRepository extends JpaRepository<SupportTicket, UUID> {

    Page<SupportTicket> findByStatusInOrderByCreatedAtDesc(Collection<TicketStatus> statuses, Pageable page);

    Page<SupportTicket> findAllByOrderByCreatedAtDesc(Pageable page);

    List<SupportTicket> findByUserIdOrderByCreatedAtDesc(UUID userId, Pageable page);

    long countByStatusNot(TicketStatus status);
}
