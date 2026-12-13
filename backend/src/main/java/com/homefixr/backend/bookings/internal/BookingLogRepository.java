package com.homefixr.backend.bookings.internal;

import java.util.List;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;

public interface BookingLogRepository extends JpaRepository<BookingLog, Long> {

    List<BookingLog> findByBookingIdOrderByIdAsc(UUID bookingId);
}
