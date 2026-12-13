package com.homefixr.backend.workers.internal;

import com.homefixr.backend.workers.NearbyWorkerSummary;
import com.homefixr.backend.workers.WorkerCandidate;
import java.util.List;
import java.util.UUID;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Repository;

/**
 * PostGIS search for approved, available, active workers with a skill, whose own service radius
 * covers the search point. Nearest first, then best rated.
 */
@Repository
public class NearbyWorkerQuery {

    /** The largest service radius a worker can choose (worker_profiles.service_radius_km). */
    private static final int MAX_RADIUS_METRES = 50_000;

    private static final String SQL = """
            WITH point AS (SELECT ST_SetSRID(ST_MakePoint(:lng, :lat), 4326)::geography AS pt)
            SELECT wp.user_id, u.full_name, u.phone, wp.available, wp.profile_photo_id, wp.experience_years,
                   wp.rating_sum, wp.rating_count,
                   ST_Distance(wp.base_location, point.pt) AS distance_m
            FROM worker_profiles wp
            CROSS JOIN point
            JOIN users u ON u.id = wp.user_id AND u.status = 'ACTIVE'
            JOIN worker_skills ws ON ws.worker_id = wp.user_id AND ws.category_id = :categoryId
            WHERE wp.verification_status = 'APPROVED'
              AND (:onlyAvailable = FALSE OR wp.available)
              AND wp.user_id <> :viewerId
              AND ST_DWithin(wp.base_location, point.pt, :maxRadius)
              AND ST_DWithin(wp.base_location, point.pt, wp.service_radius_km * 1000)
            ORDER BY distance_m,
                     wp.rating_sum::numeric / NULLIF(wp.rating_count, 0) DESC NULLS LAST,
                     wp.user_id
            LIMIT :limit
            """;

    private final JdbcClient jdbc;

    NearbyWorkerQuery(JdbcClient jdbc) {
        this.jdbc = jdbc;
    }

    public List<NearbyWorkerSummary> find(long categoryId, double lat, double lng, UUID viewerId, int limit) {
        return jdbc.sql(SQL)
                .param("lat", lat)
                .param("lng", lng)
                .param("categoryId", categoryId)
                .param("viewerId", viewerId)
                .param("maxRadius", MAX_RADIUS_METRES)
                .param("limit", limit)
                .param("onlyAvailable", true)
                .query((rs, n) -> {
                    int count = rs.getInt("rating_count");
                    Double average = count == 0 ? null : Math.round(rs.getInt("rating_sum") * 10.0 / count) / 10.0;
                    return new NearbyWorkerSummary(
                            rs.getObject("user_id", UUID.class),
                            rs.getString("full_name"),
                            rs.getObject("profile_photo_id", UUID.class),
                            rs.getInt("experience_years"),
                            Math.round(rs.getDouble("distance_m") / 100.0) / 10.0,
                            average,
                            count);
                })
                .list();
    }

    /** Approved, active workers with the skill whose area covers the point; {@code onlyAvailable} drops offline ones. */
    public List<WorkerCandidate> candidates(long categoryId, double lat, double lng, boolean onlyAvailable, int limit) {
        return jdbc.sql(SQL)
                .param("lat", lat)
                .param("lng", lng)
                .param("categoryId", categoryId)
                .param("viewerId", new UUID(0, 0))
                .param("maxRadius", MAX_RADIUS_METRES)
                .param("limit", limit)
                .param("onlyAvailable", onlyAvailable)
                .query((rs, n) -> new WorkerCandidate(
                        rs.getObject("user_id", UUID.class),
                        rs.getString("full_name"),
                        rs.getString("phone"),
                        rs.getBoolean("available"),
                        (int) Math.round(rs.getDouble("distance_m"))))
                .list();
    }
}
