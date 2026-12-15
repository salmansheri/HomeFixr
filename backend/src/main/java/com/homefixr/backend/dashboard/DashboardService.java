package com.homefixr.backend.dashboard;

import com.homefixr.backend.dashboard.DashboardView.DayView;
import java.math.BigDecimal;
import java.util.List;
import java.util.Map;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class DashboardService {

    private final JdbcTemplate jdbc;

    DashboardService(JdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    @Transactional(readOnly = true)
    public DashboardView get() {
        Map<String, Object> r = jdbc.queryForMap("""
                SELECT
                  (SELECT count(*) FROM bookings
                     WHERE (created_at AT TIME ZONE 'Asia/Kolkata')::date = (now() AT TIME ZONE 'Asia/Kolkata')::date) AS bookings_today,
                  (SELECT count(*) FROM bookings WHERE status IN ('REQUESTED','ACCEPTED','ON_THE_WAY','IN_PROGRESS')) AS open_bookings,
                  (SELECT count(*) FROM bookings WHERE status = 'REQUESTED') AS finding_worker,
                  (SELECT count(*) FROM bookings WHERE status = 'COMPLETED' AND updated_at >= now() - interval '7 days') AS completed_7,
                  (SELECT count(*) FROM bookings WHERE status = 'CANCELLED' AND updated_at >= now() - interval '7 days') AS cancelled_7,
                  (SELECT coalesce(sum(amount - refunded_amount), 0) FROM payments
                     WHERE status <> 'DUE' AND paid_at >= now() - interval '30 days') AS collected_30,
                  (SELECT coalesce(sum(commission_amount), 0) FROM payments
                     WHERE status <> 'DUE' AND paid_at >= now() - interval '30 days') AS commission_30,
                  (SELECT count(*) FROM worker_profiles p JOIN users u ON u.id = p.user_id
                     WHERE p.verification_status = 'APPROVED' AND p.available AND u.status = 'ACTIVE') AS online_now,
                  (SELECT count(*) FROM worker_profiles WHERE verification_status = 'APPROVED') AS approved,
                  (SELECT count(*) FROM worker_profiles WHERE verification_status = 'PENDING') AS awaiting_review,
                  (SELECT count(*) FROM user_roles r JOIN users u ON u.id = r.user_id
                     WHERE r.role_id = 1 AND u.status = 'ACTIVE') AS customers,
                  (SELECT count(*) FROM support_tickets WHERE status <> 'RESOLVED') AS open_tickets,
                  (SELECT count(*) FROM support_tickets WHERE status <> 'RESOLVED' AND category = 'SAFETY') AS open_safety
                """);
        List<DayView> days = jdbc.query("""
                SELECT d::date AS day,
                  (SELECT count(*) FROM bookings b WHERE (b.created_at AT TIME ZONE 'Asia/Kolkata')::date = d::date) AS booked,
                  (SELECT count(*) FROM bookings b WHERE b.status = 'COMPLETED'
                     AND (b.updated_at AT TIME ZONE 'Asia/Kolkata')::date = d::date) AS completed,
                  (SELECT coalesce(sum(p.amount), 0) FROM payments p WHERE p.status <> 'DUE'
                     AND (p.paid_at AT TIME ZONE 'Asia/Kolkata')::date = d::date) AS collected
                FROM generate_series((now() AT TIME ZONE 'Asia/Kolkata')::date - 13,
                                     (now() AT TIME ZONE 'Asia/Kolkata')::date, interval '1 day') AS d
                ORDER BY d
                """, (rs, i) -> new DayView(rs.getString("day"), rs.getLong("booked"), rs.getLong("completed"),
                rs.getBigDecimal("collected")));
        return new DashboardView(n(r, "bookings_today"), n(r, "open_bookings"), n(r, "finding_worker"),
                n(r, "completed_7"), n(r, "cancelled_7"), money(r, "collected_30"), money(r, "commission_30"),
                n(r, "online_now"), n(r, "approved"), n(r, "awaiting_review"), n(r, "customers"),
                n(r, "open_tickets"), n(r, "open_safety"), days);
    }

    private static long n(Map<String, Object> r, String key) {
        return ((Number) r.get(key)).longValue();
    }

    private static BigDecimal money(Map<String, Object> r, String key) {
        return new BigDecimal(r.get(key).toString());
    }
}
