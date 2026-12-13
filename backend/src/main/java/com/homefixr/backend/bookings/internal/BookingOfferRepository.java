package com.homefixr.backend.bookings.internal;

import com.homefixr.backend.bookings.OfferStatus;
import java.time.Instant;
import java.util.List;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;

public interface BookingOfferRepository extends JpaRepository<BookingOffer, BookingOffer.Key> {

    List<BookingOffer> findByIdBookingId(UUID bookingId);

    List<BookingOffer> findByIdBookingIdAndStatus(UUID bookingId, OfferStatus status);

    List<BookingOffer> findByIdWorkerIdAndStatusAndExpiresAtAfterOrderByExpiresAtAsc(UUID workerId, OfferStatus status,
                                                                                  Instant now);
}
