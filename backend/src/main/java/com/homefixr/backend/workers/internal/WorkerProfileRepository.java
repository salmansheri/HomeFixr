package com.homefixr.backend.workers.internal;

import com.homefixr.backend.workers.VerificationStatus;
import java.util.UUID;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface WorkerProfileRepository extends JpaRepository<WorkerProfile, UUID> {

    Page<WorkerProfile> findByVerificationStatus(VerificationStatus status, Pageable pageable);

    /** In one statement, so two reviews landing together can't overwrite each other's count. */
    @Modifying(flushAutomatically = true, clearAutomatically = true)
    @Query("update WorkerProfile p set p.ratingSum = p.ratingSum + :stars, p.ratingCount = p.ratingCount + 1 where p.userId = :id")
    int addRating(@Param("id") UUID workerId, @Param("stars") int stars);
}
