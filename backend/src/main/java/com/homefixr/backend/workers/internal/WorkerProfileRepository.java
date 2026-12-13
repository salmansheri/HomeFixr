package com.homefixr.backend.workers.internal;

import com.homefixr.backend.workers.VerificationStatus;
import java.util.UUID;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;

public interface WorkerProfileRepository extends JpaRepository<WorkerProfile, UUID> {

    Page<WorkerProfile> findByVerificationStatus(VerificationStatus status, Pageable pageable);
}
