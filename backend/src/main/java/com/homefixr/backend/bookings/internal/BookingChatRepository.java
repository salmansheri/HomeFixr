package com.homefixr.backend.bookings.internal;

import java.util.List;
import java.util.UUID;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;

public interface BookingChatRepository extends JpaRepository<BookingChatMessage, Long> {

    /** Newest first; callers reverse it. */
    List<BookingChatMessage> findByBookingIdOrderByIdDesc(UUID bookingId, Pageable page);
}
