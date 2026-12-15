-- Milestone 5, second part: in-app chat between customer and worker, the admin audit log, and
-- privacy basics (consent and account deletion).

-- Messages on a booking, between its customer and its assigned worker. Neither sees the other's phone.
CREATE TABLE booking_messages (
    id          BIGINT        GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    booking_id  UUID          NOT NULL REFERENCES bookings (id),
    sender_id   UUID          NOT NULL REFERENCES users (id),
    body        VARCHAR(1000) NOT NULL CHECK (length(body) > 0),
    created_at  TIMESTAMPTZ   NOT NULL DEFAULT now()
);

CREATE INDEX booking_messages_booking_idx ON booking_messages (booking_id, id);

-- Every change an admin makes (any non-GET call under /api/v1/admin), written by a request filter.
CREATE TABLE admin_audit_log (
    id          BIGINT       GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    admin_id    UUID         NOT NULL REFERENCES users (id),
    method      VARCHAR(10)  NOT NULL,
    path        VARCHAR(300) NOT NULL,
    status      SMALLINT     NOT NULL,
    created_at  TIMESTAMPTZ  NOT NULL DEFAULT now()
);

CREATE INDEX admin_audit_log_created_idx ON admin_audit_log (created_at DESC);

-- Which version of the terms and privacy notice the user accepted, and when.
ALTER TABLE users
    ADD COLUMN consent_version VARCHAR(20),
    ADD COLUMN consent_at      TIMESTAMPTZ,
    ADD COLUMN deleted_at      TIMESTAMPTZ;
