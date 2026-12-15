-- Milestone 4: payments, the worker earnings ledger, refunds and reviews.
--
-- Customers pay after a job is COMPLETED: online through a Razorpay payment link (UPI or card), or
-- in cash to the worker, who confirms it. Commission is taken from each payment at the rate in
-- force when it was paid. Money amounts are INR with two decimals.

-- One row; admins change the commission rate in the admin panel.
CREATE TABLE platform_settings (
    id                  SMALLINT      PRIMARY KEY CHECK (id = 1),
    commission_percent  NUMERIC(5, 2) NOT NULL CHECK (commission_percent BETWEEN 0 AND 50),
    updated_by          UUID          REFERENCES users (id),
    updated_at          TIMESTAMPTZ   NOT NULL DEFAULT now()
);

INSERT INTO platform_settings (id, commission_percent) VALUES (1, 15.00);

-- One per booking, created when the customer opens a payment link or the worker confirms cash.
-- DUE: a payment link is open but unpaid.
CREATE TABLE payments (
    id                   UUID          PRIMARY KEY DEFAULT gen_random_uuid(),
    receipt_no           BIGINT        GENERATED ALWAYS AS IDENTITY UNIQUE,
    booking_id           UUID          NOT NULL UNIQUE REFERENCES bookings (id),
    customer_id          UUID          NOT NULL REFERENCES users (id),
    worker_id            UUID          NOT NULL REFERENCES users (id),
    amount               NUMERIC(10, 2) NOT NULL CHECK (amount > 0),
    method               VARCHAR(10)   NOT NULL CHECK (method IN ('ONLINE', 'CASH')),
    status               VARCHAR(20)   NOT NULL
        CHECK (status IN ('DUE', 'PAID', 'PARTIALLY_REFUNDED', 'REFUNDED')),
    -- Set when paid: the rate then in force and what it came to.
    commission_percent   NUMERIC(5, 2),
    commission_amount    NUMERIC(10, 2),
    refunded_amount      NUMERIC(10, 2) NOT NULL DEFAULT 0 CHECK (refunded_amount >= 0 AND refunded_amount <= amount),
    gateway_link_id      VARCHAR(40)   UNIQUE, -- Razorpay payment link (plink_...)
    gateway_link_url     VARCHAR(300),
    gateway_payment_id   VARCHAR(40)   UNIQUE, -- Razorpay payment (pay_...)
    paid_at              TIMESTAMPTZ,
    created_at           TIMESTAMPTZ   NOT NULL DEFAULT now(),
    updated_at           TIMESTAMPTZ   NOT NULL DEFAULT now(),
    CHECK (status = 'DUE' OR (paid_at IS NOT NULL AND commission_amount IS NOT NULL))
);

CREATE INDEX idx_payments_status ON payments (status, created_at DESC);
CREATE INDEX idx_payments_worker ON payments (worker_id, created_at DESC);

CREATE TABLE refunds (
    id                 UUID          PRIMARY KEY DEFAULT gen_random_uuid(),
    payment_id         UUID          NOT NULL REFERENCES payments (id),
    amount             NUMERIC(10, 2) NOT NULL CHECK (amount > 0),
    reason             VARCHAR(300)  NOT NULL,
    gateway_refund_id  VARCHAR(40),  -- NULL for cash payments, refunded outside the app
    created_by         UUID          NOT NULL REFERENCES users (id),
    created_at         TIMESTAMPTZ   NOT NULL DEFAULT now()
);

CREATE INDEX idx_refunds_payment ON refunds (payment_id, created_at);

-- What HomeFixr owes each worker. A worker's balance is the sum of amount: positive means HomeFixr
-- owes the worker, negative means the worker owes HomeFixr (commission on cash jobs).
--   EARNING     + online payment minus commission
--   COMMISSION  - commission on a cash payment the worker kept
--   REFUND      - the worker's share of a refund
--   PAYOUT      - money HomeFixr sent the worker
--   SETTLEMENT  + money the worker paid HomeFixr
CREATE TABLE worker_ledger (
    id          BIGINT        GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    worker_id   UUID          NOT NULL REFERENCES users (id),
    type        VARCHAR(12)   NOT NULL
        CHECK (type IN ('EARNING', 'COMMISSION', 'REFUND', 'PAYOUT', 'SETTLEMENT')),
    amount      NUMERIC(10, 2) NOT NULL CHECK (amount <> 0),
    payment_id  UUID          REFERENCES payments (id),
    reference   VARCHAR(100), -- payouts: the UPI or bank transfer reference
    note        VARCHAR(300),
    created_by  UUID          REFERENCES users (id),
    created_at  TIMESTAMPTZ   NOT NULL DEFAULT now(),
    CHECK ((type IN ('PAYOUT', 'SETTLEMENT')) = (payment_id IS NULL))
);

CREATE INDEX idx_worker_ledger_worker ON worker_ledger (worker_id, id DESC);

-- One review per completed booking, by its customer.
CREATE TABLE reviews (
    booking_id   UUID          PRIMARY KEY REFERENCES bookings (id),
    worker_id    UUID          NOT NULL REFERENCES users (id),
    customer_id  UUID          NOT NULL REFERENCES users (id),
    stars        SMALLINT      NOT NULL CHECK (stars BETWEEN 1 AND 5),
    comment      VARCHAR(500),
    created_at   TIMESTAMPTZ   NOT NULL DEFAULT now()
);

CREATE INDEX idx_reviews_worker ON reviews (worker_id, created_at DESC);
