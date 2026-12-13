package com.homefixr.backend.bookings.internal;

import com.homefixr.backend.bookings.BookingStatus;
import jakarta.persistence.LockModeType;
import java.time.Instant;
import java.util.Collection;
import java.util.List;
import java.util.Optional;
import java.util.Set;
import java.util.UUID;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface BookingRepository extends JpaRepository<Booking, UUID> {

    /** Row lock for every status change, so dispatch, accepts and cancels never interleave. */
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select b from Booking b where b.id = :id")
    Optional<Booking> findForUpdate(@Param("id") UUID id);

    List<Booking> findByCustomerIdAndStatusInOrderByCreatedAtDesc(UUID customerId, Collection<BookingStatus> statuses);

    Page<Booking> findByCustomerIdAndStatusInOrderByCreatedAtDesc(UUID customerId, Collection<BookingStatus> statuses,
                                                                Pageable pageable);

    List<Booking> findByWorkerIdAndStatusInOrderByCreatedAtDesc(UUID workerId, Collection<BookingStatus> statuses);

    Page<Booking> findByWorkerIdAndStatusInOrderByCreatedAtDesc(UUID workerId, Collection<BookingStatus> statuses,
                                                              Pageable pageable);

    long countByCustomerIdAndStatusIn(UUID customerId, Collection<BookingStatus> statuses);

    Page<Booking> findByStatusInOrderByCreatedAtDesc(Collection<BookingStatus> statuses, Pageable pageable);

    /** Workers busy right now: on a job, or holding an accepted "as soon as possible" booking. */
    @Query("""
            select distinct b.workerId from Booking b
            where b.workerId in :workerIds
              and (b.status in (com.homefixr.backend.bookings.BookingStatus.ON_THE_WAY,
                                com.homefixr.backend.bookings.BookingStatus.IN_PROGRESS)
                   or (b.status = com.homefixr.backend.bookings.BookingStatus.ACCEPTED and b.scheduledFor is null))
            """)
    Set<UUID> busyNow(@Param("workerIds") Collection<UUID> workerIds);

    /** Workers who already hold a booking in the same slot. */
    @Query("""
            select distinct b.workerId from Booking b
            where b.workerId in :workerIds and b.scheduledFor = :slot
              and b.status in (com.homefixr.backend.bookings.BookingStatus.ACCEPTED,
                               com.homefixr.backend.bookings.BookingStatus.ON_THE_WAY,
                               com.homefixr.backend.bookings.BookingStatus.IN_PROGRESS)
            """)
    Set<UUID> busyInSlot(@Param("workerIds") Collection<UUID> workerIds, @Param("slot") Instant slot);
}
