-- Milestone 1: auth sessions, customer addresses, worker profiles and uploaded files.
-- Locations are stored as lat/lng columns; a generated geography column backs the
-- PostGIS distance queries in Milestone 2 without the entities having to map it.

CREATE TABLE refresh_tokens (
    id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id     UUID        NOT NULL REFERENCES users (id) ON DELETE CASCADE,
    token_hash  VARCHAR(64)    NOT NULL UNIQUE, -- SHA-256 hex; the raw token is never stored
    expires_at  TIMESTAMPTZ NOT NULL,
    revoked_at  TIMESTAMPTZ,
    created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_refresh_tokens_user ON refresh_tokens (user_id);

CREATE TABLE addresses (
    id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id     UUID          NOT NULL REFERENCES users (id) ON DELETE CASCADE,
    label       VARCHAR(10)   NOT NULL CHECK (label IN ('HOME', 'WORK', 'OTHER')),
    line1       VARCHAR(200)  NOT NULL,
    line2       VARCHAR(200),
    landmark    VARCHAR(120),
    city        VARCHAR(80)   NOT NULL,
    pincode     VARCHAR(6)      NOT NULL,
    latitude    DOUBLE PRECISION NOT NULL CHECK (latitude BETWEEN -90 AND 90),
    longitude   DOUBLE PRECISION NOT NULL CHECK (longitude BETWEEN -180 AND 180),
    location    GEOGRAPHY(Point, 4326)
        GENERATED ALWAYS AS (ST_SetSRID(ST_MakePoint(longitude, latitude), 4326)::geography) STORED,
    is_default  BOOLEAN       NOT NULL DEFAULT FALSE,
    created_at  TIMESTAMPTZ   NOT NULL DEFAULT now(),
    updated_at  TIMESTAMPTZ   NOT NULL DEFAULT now()
);

CREATE INDEX idx_addresses_user ON addresses (user_id);
CREATE UNIQUE INDEX uq_addresses_one_default ON addresses (user_id) WHERE is_default;

CREATE TABLE files (
    id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    owner_id      UUID         NOT NULL REFERENCES users (id) ON DELETE CASCADE,
    kind          VARCHAR(20)  NOT NULL CHECK (kind IN ('PROFILE_PHOTO', 'WORK_PHOTO', 'ID_DOCUMENT')),
    content_type  VARCHAR(100) NOT NULL,
    size_bytes    BIGINT       NOT NULL CHECK (size_bytes > 0),
    storage_key   VARCHAR(255) NOT NULL UNIQUE,
    created_at    TIMESTAMPTZ  NOT NULL DEFAULT now()
);

CREATE INDEX idx_files_owner ON files (owner_id);

CREATE TABLE worker_profiles (
    user_id              UUID PRIMARY KEY REFERENCES users (id) ON DELETE CASCADE,
    bio                  VARCHAR(500),
    experience_years     SMALLINT     NOT NULL CHECK (experience_years BETWEEN 0 AND 60),
    base_latitude        DOUBLE PRECISION NOT NULL CHECK (base_latitude BETWEEN -90 AND 90),
    base_longitude       DOUBLE PRECISION NOT NULL CHECK (base_longitude BETWEEN -180 AND 180),
    base_location        GEOGRAPHY(Point, 4326)
        GENERATED ALWAYS AS (ST_SetSRID(ST_MakePoint(base_longitude, base_latitude), 4326)::geography) STORED,
    service_radius_km    SMALLINT     NOT NULL CHECK (service_radius_km BETWEEN 1 AND 50),
    profile_photo_id     UUID REFERENCES files (id),
    id_document_id       UUID         NOT NULL REFERENCES files (id),
    verification_status  VARCHAR(10)  NOT NULL DEFAULT 'PENDING'
        CHECK (verification_status IN ('PENDING', 'APPROVED', 'REJECTED')),
    rejection_reason     VARCHAR(300),
    submitted_at         TIMESTAMPTZ  NOT NULL DEFAULT now(),
    reviewed_at          TIMESTAMPTZ,
    reviewed_by          UUID REFERENCES users (id),
    created_at           TIMESTAMPTZ  NOT NULL DEFAULT now(),
    updated_at           TIMESTAMPTZ  NOT NULL DEFAULT now()
);

CREATE INDEX idx_worker_profiles_status ON worker_profiles (verification_status, submitted_at);
CREATE INDEX idx_worker_profiles_location ON worker_profiles USING GIST (base_location);

CREATE TABLE worker_skills (
    worker_id    UUID   NOT NULL REFERENCES worker_profiles (user_id) ON DELETE CASCADE,
    category_id  BIGINT NOT NULL REFERENCES categories (id),
    PRIMARY KEY (worker_id, category_id)
);

CREATE TABLE worker_photos (
    worker_id   UUID     NOT NULL REFERENCES worker_profiles (user_id) ON DELETE CASCADE,
    file_id     UUID     NOT NULL REFERENCES files (id),
    sort_order  INT      NOT NULL DEFAULT 0,
    PRIMARY KEY (worker_id, file_id)
);
