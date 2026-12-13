-- Milestone 3: bookings, dispatch offers, the booking timeline and push tokens.
--
-- A booking moves REQUESTED -> ACCEPTED -> ON_THE_WAY -> IN_PROGRESS -> COMPLETED, or to CANCELLED
-- from any state before COMPLETED. Service, price and address are copied onto the booking so later
-- catalog or address edits don't change a booking that was already made.

CREATE TABLE bookings (
    id               UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    customer_id      UUID          NOT NULL REFERENCES users (id),
    worker_id        UUID          REFERENCES users (id),
    service_id       BIGINT        NOT NULL REFERENCES services (id),
    category_id      BIGINT        NOT NULL REFERENCES categories (id),
    service_name     VARCHAR(120)  NOT NULL,
    base_price       NUMERIC(10, 2) NOT NULL CHECK (base_price >= 0),
    price_unit       VARCHAR(10)   NOT NULL CHECK (price_unit IN ('VISIT', 'HOUR')),
    address_line     VARCHAR(600)  NOT NULL,
    address_label    VARCHAR(10)   NOT NULL,
    address_area     VARCHAR(100)  NOT NULL, -- city and pincode: all a worker sees before accepting
    latitude         DOUBLE PRECISION NOT NULL CHECK (latitude BETWEEN -90 AND 90),
    longitude        DOUBLE PRECISION NOT NULL CHECK (longitude BETWEEN -180 AND 180),
    location         GEOGRAPHY(Point, 4326)
        GENERATED ALWAYS AS (ST_SetSRID(ST_MakePoint(longitude, latitude), 4326)::geography) STORED,
    scheduled_for    TIMESTAMPTZ,  -- start of the chosen slot; NULL means "as soon as possible"
    note             VARCHAR(500),
    status           VARCHAR(12)   NOT NULL DEFAULT 'REQUESTED'
        CHECK (status IN ('REQUESTED', 'ACCEPTED', 'ON_THE_WAY', 'IN_PROGRESS', 'COMPLETED', 'CANCELLED')),
    dispatch_round   SMALLINT      NOT NULL DEFAULT 0,
    cancelled_by     VARCHAR(10)   CHECK (cancelled_by IN ('CUSTOMER', 'WORKER', 'ADMIN', 'SYSTEM')),
    cancel_reason    VARCHAR(300),
    accepted_at      TIMESTAMPTZ,
    on_the_way_at    TIMESTAMPTZ,
    started_at       TIMESTAMPTZ,
    completed_at     TIMESTAMPTZ,
    cancelled_at     TIMESTAMPTZ,
    created_at       TIMESTAMPTZ   NOT NULL DEFAULT now(),
    updated_at       TIMESTAMPTZ   NOT NULL DEFAULT now(),
    version          INT           NOT NULL DEFAULT 0,
    CHECK (status = 'REQUESTED' OR status = 'CANCELLED' OR worker_id IS NOT NULL)
);

CREATE INDEX idx_bookings_customer ON bookings (customer_id, created_at DESC);
CREATE INDEX idx_bookings_worker ON bookings (worker_id, created_at DESC);
CREATE INDEX idx_bookings_status ON bookings (status, created_at DESC);

-- One offer per worker per booking; a later dispatch round re-opens it.
CREATE TABLE booking_offers (
    booking_id    UUID         NOT NULL REFERENCES bookings (id) ON DELETE CASCADE,
    worker_id     UUID         NOT NULL REFERENCES users (id),
    round         SMALLINT     NOT NULL,
    status        VARCHAR(10)  NOT NULL
        CHECK (status IN ('OFFERED', 'DECLINED', 'EXPIRED', 'ACCEPTED', 'WITHDRAWN')),
    distance_m    INT          NOT NULL,
    offered_at    TIMESTAMPTZ  NOT NULL,
    expires_at    TIMESTAMPTZ  NOT NULL,
    responded_at  TIMESTAMPTZ,
    PRIMARY KEY (booking_id, worker_id)
);

CREATE INDEX idx_booking_offers_open ON booking_offers (worker_id, expires_at) WHERE status = 'OFFERED';

-- Timeline of every status change, for the apps and for admins.
CREATE TABLE booking_events (
    id           BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    booking_id   UUID         NOT NULL REFERENCES bookings (id) ON DELETE CASCADE,
    status       VARCHAR(12)  NOT NULL,
    actor        VARCHAR(10)  NOT NULL CHECK (actor IN ('CUSTOMER', 'WORKER', 'ADMIN', 'SYSTEM')),
    actor_id     UUID         REFERENCES users (id),
    note         VARCHAR(300),
    created_at   TIMESTAMPTZ  NOT NULL DEFAULT now()
);

CREATE INDEX idx_booking_events_booking ON booking_events (booking_id, id);

-- Expo push tokens (delivered through FCM on Android). A token belongs to one user at a time.
CREATE TABLE push_tokens (
    token       VARCHAR(255) PRIMARY KEY,
    user_id     UUID         NOT NULL REFERENCES users (id) ON DELETE CASCADE,
    platform    VARCHAR(10)  NOT NULL CHECK (platform IN ('android', 'ios', 'web')),
    created_at  TIMESTAMPTZ  NOT NULL DEFAULT now(),
    updated_at  TIMESTAMPTZ  NOT NULL DEFAULT now()
);

CREATE INDEX idx_push_tokens_user ON push_tokens (user_id);
