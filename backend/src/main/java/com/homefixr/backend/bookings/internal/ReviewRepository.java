package com.homefixr.backend.bookings.internal;

import java.util.List;
import java.util.UUID;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;

public interface ReviewRepository extends JpaRepository<Review, UUID> {

    List<Review> findByWorkerIdOrderByCreatedAtDesc(UUID workerId, Pageable pageable);
}
