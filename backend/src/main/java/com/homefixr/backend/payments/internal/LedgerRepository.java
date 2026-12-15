package com.homefixr.backend.payments.internal;

import java.math.BigDecimal;
import java.util.List;
import java.util.UUID;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface LedgerRepository extends JpaRepository<LedgerEntry, Long> {

    List<LedgerEntry> findByWorkerIdOrderByIdDesc(UUID workerId, Pageable pageable);

    @Query("select coalesce(sum(e.amount), 0) from LedgerEntry e where e.workerId = :workerId")
    BigDecimal balance(@Param("workerId") UUID workerId);

    /** One row per worker with ledger entries: [worker_id, balance, last payout time], largest balance first. */
    @Query(value = """
            select worker_id, sum(amount) as balance, max(created_at) filter (where type = 'PAYOUT') as last_payout
            from worker_ledger group by worker_id order by balance desc
            """, countQuery = "select count(distinct worker_id) from worker_ledger", nativeQuery = true)
    Page<Object[]> balances(Pageable pageable);

    /** [owed to workers, owed by workers] across all balances. */
    @Query(value = """
            select coalesce(sum(b) filter (where b > 0), 0), coalesce(-sum(b) filter (where b < 0), 0)
            from (select sum(amount) as b from worker_ledger group by worker_id) t
            """, nativeQuery = true)
    List<Object[]> outstanding();
}
