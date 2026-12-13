-- Milestone 2: catalog management, worker availability and the ratings aggregate.

-- Availability: workers switch themselves on and off. Only approved, available workers are
-- shown to customers. Rejection or a return to review switches a worker off.
ALTER TABLE worker_profiles
    ADD COLUMN available         BOOLEAN     NOT NULL DEFAULT FALSE,
    ADD COLUMN availability_changed_at TIMESTAMPTZ,
    -- Ratings aggregate, kept up to date when reviews are added (Milestone 4).
    -- The average is rating_sum / rating_count; both stay 0 until the first review.
    ADD COLUMN rating_sum        INT         NOT NULL DEFAULT 0 CHECK (rating_sum >= 0),
    ADD COLUMN rating_count      INT         NOT NULL DEFAULT 0 CHECK (rating_count >= 0);

-- Partial index for the "workers near me" query: approved and available workers by location.
CREATE INDEX idx_worker_profiles_searchable ON worker_profiles USING GIST (base_location)
    WHERE verification_status = 'APPROVED' AND available;

CREATE INDEX idx_worker_skills_category ON worker_skills (category_id);

ALTER TABLE services
    ADD COLUMN sort_order INT NOT NULL DEFAULT 0;

CREATE INDEX idx_services_active ON services (category_id, sort_order) WHERE active;

-- No services are seeded: admins add services and their real base prices from the admin panel.
