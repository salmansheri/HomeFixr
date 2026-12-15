package com.homefixr.backend.payments.internal;

import com.homefixr.backend.payments.PaymentStatus;
import jakarta.persistence.LockModeType;
import java.util.Collection;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface PaymentRepository extends JpaRepository<Payment, UUID> {

    Optional<Payment> findByBookingId(UUID bookingId);

    Optional<Payment> findByGatewayLinkId(String linkId);

    /** Row locks for every change, so the browser callback, the webhook and a cash confirm can't both pay. */
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select p from Payment p where p.bookingId = :bookingId")
    Optional<Payment> lockByBookingId(@Param("bookingId") UUID bookingId);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select p from Payment p where p.gatewayLinkId = :linkId")
    Optional<Payment> lockByLinkId(@Param("linkId") String linkId);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select p from Payment p where p.id = :id")
    Optional<Payment> lockById(@Param("id") UUID id);

    Page<Payment> findByStatusInOrderByCreatedAtDesc(Collection<PaymentStatus> statuses, Pageable pageable);

    /** Money in, all time: [online collected, cash collected, commission, refunded, paid count]. */
    @Query(value = """
            select coalesce(sum(amount) filter (where method = 'ONLINE'), 0),
                   coalesce(sum(amount) filter (where method = 'CASH'), 0),
                   coalesce(sum(commission_amount), 0),
                   coalesce(sum(refunded_amount), 0),
                   count(*)
            from payments where status <> 'DUE'
            """, nativeQuery = true)
    List<Object[]> totals();
}
