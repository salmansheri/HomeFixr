-- Milestone 5: support chatbot, knowledge base and support tickets.
--
-- The chatbot answers only from the knowledge base and the user's own bookings and payments. When
-- it can't, or the user asks for a person, or the topic is safety or a payment dispute, it opens a
-- support ticket carrying the conversation, which staff handle in the admin support inbox.

-- What the bot may say. Admins edit these; matching is by words in the question and keywords.
CREATE TABLE kb_articles (
    id          BIGINT       GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    topic       VARCHAR(20)  NOT NULL
        CHECK (topic IN ('BOOKING', 'CANCELLATION', 'PAYMENT', 'REFUND', 'PRICING', 'ACCOUNT', 'SAFETY', 'WORKER')),
    question    VARCHAR(200) NOT NULL,
    answer      VARCHAR(2000) NOT NULL,
    -- Extra words that should match, space separated: synonyms, Tamil words, common misspellings.
    keywords    VARCHAR(500) NOT NULL DEFAULT '',
    active      BOOLEAN      NOT NULL DEFAULT TRUE,
    updated_by  UUID         REFERENCES users (id),
    updated_at  TIMESTAMPTZ  NOT NULL DEFAULT now()
);

CREATE TABLE chat_conversations (
    id               UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id          UUID        NOT NULL REFERENCES users (id),
    -- Bot replies in a row that couldn't answer; two escalate to a person.
    unanswered_streak SMALLINT   NOT NULL DEFAULT 0,
    created_at       TIMESTAMPTZ NOT NULL DEFAULT now(),
    last_message_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX chat_conversations_user_idx ON chat_conversations (user_id, last_message_at DESC);

CREATE TABLE chat_messages (
    id               BIGINT      GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    conversation_id  UUID        NOT NULL REFERENCES chat_conversations (id),
    role             VARCHAR(4)  NOT NULL CHECK (role IN ('USER', 'BOT')),
    content          VARCHAR(2000) NOT NULL,
    -- Bot replies only: what the question was taken to be about, whether it was answered, and how.
    intent           VARCHAR(20),
    answered         BOOLEAN,
    source           VARCHAR(10) CHECK (source IN ('MODEL', 'CACHE', 'TEMPLATE')),
    feedback         SMALLINT    CHECK (feedback IN (-1, 1)),
    latency_ms       INTEGER,
    prompt_tokens    INTEGER,
    output_tokens    INTEGER,
    created_at       TIMESTAMPTZ NOT NULL DEFAULT now(),
    CHECK (role = 'BOT' OR (intent IS NULL AND answered IS NULL AND source IS NULL AND feedback IS NULL))
);

CREATE INDEX chat_messages_conversation_idx ON chat_messages (conversation_id, id);
CREATE INDEX chat_messages_bot_created_idx ON chat_messages (created_at) WHERE role = 'BOT';

-- Questions the bot couldn't answer, for staff to turn into knowledge-base articles.
CREATE TABLE unanswered_questions (
    id               BIGINT      GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    conversation_id  UUID        NOT NULL REFERENCES chat_conversations (id),
    question         VARCHAR(2000) NOT NULL,
    language         VARCHAR(2)  NOT NULL CHECK (language IN ('en', 'ta')),
    handled          BOOLEAN     NOT NULL DEFAULT FALSE,
    created_at       TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX unanswered_questions_open_idx ON unanswered_questions (created_at DESC) WHERE NOT handled;

-- Complaints, disputes, safety reports (SOS) and chatbot hand-offs.
CREATE TABLE support_tickets (
    id               UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
    number           BIGINT      GENERATED ALWAYS AS IDENTITY UNIQUE,
    user_id          UUID        NOT NULL REFERENCES users (id),
    booking_id       UUID        REFERENCES bookings (id),
    conversation_id  UUID        REFERENCES chat_conversations (id),
    category         VARCHAR(10) NOT NULL CHECK (category IN ('COMPLAINT', 'DISPUTE', 'SAFETY', 'OTHER')),
    source           VARCHAR(10) NOT NULL CHECK (source IN ('CHATBOT', 'REPORT', 'SOS')),
    status           VARCHAR(10) NOT NULL DEFAULT 'OPEN' CHECK (status IN ('OPEN', 'ASSIGNED', 'RESOLVED')),
    description      VARCHAR(2000) NOT NULL,
    assignee_id      UUID        REFERENCES users (id),
    resolution       VARCHAR(2000),
    created_at       TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at       TIMESTAMPTZ NOT NULL DEFAULT now(),
    resolved_at      TIMESTAMPTZ,
    CHECK (status <> 'ASSIGNED' OR assignee_id IS NOT NULL),
    CHECK ((status = 'RESOLVED') = (resolved_at IS NOT NULL AND resolution IS NOT NULL))
);

CREATE INDEX support_tickets_status_idx ON support_tickets (status, created_at DESC);
CREATE INDEX support_tickets_user_idx ON support_tickets (user_id, created_at DESC);

-- Starter knowledge base, written from how the app actually works. Staff refine it in the admin panel.
INSERT INTO kb_articles (topic, question, answer, keywords) VALUES
('BOOKING', 'How do I book a worker?',
 'Choose a service, pick or add your address, then book "As soon as possible" or a 2-hour slot. HomeFixr offers the job to verified workers near you and the first one to accept gets it. You can follow every step on the booking screen.',
 'book booking order hire request how start முன்பதிவு புக்'),
('BOOKING', 'When can I book a slot?',
 'Slots are 2 hours long and start between 8 am and 6 pm, up to 3 days ahead. A slot must start at least 2 hours from now. For urgent work, choose "As soon as possible".',
 'slot time schedule later tomorrow timing hours நேரம் நாளை'),
('BOOKING', 'What happens after I book?',
 'For "As soon as possible", nearby workers get a few minutes to accept, in up to 3 rounds. For a slot, the job is offered for longer before it starts. If no worker accepts, the booking is cancelled automatically and you are not charged. Once a worker accepts you see their name, then "On the way", "In progress" and "Completed".',
 'status where worker coming accepted waiting nobody no worker found எங்கே வருகிறார்'),
('BOOKING', 'How many bookings can I have at once?',
 'You can have up to 3 open bookings at a time. Once one is completed or cancelled you can book again.',
 'limit many bookings three maximum'),
('CANCELLATION', 'How do I cancel a booking?',
 'Open the booking and tap "Cancel booking". You can cancel until the worker is on the way. Cancelling is free, because you only pay after the job is completed. Once the worker is on the way, ask for help here and the HomeFixr team will sort it out.',
 'cancel cancellation stop remove call off ரத்து கேன்சல்'),
('CANCELLATION', 'Why was my booking cancelled?',
 'A booking is cancelled automatically when no nearby worker accepts it in time. A worker can also cancel before starting the job, with a reason you can see on the booking screen. You are never charged for a cancelled booking.',
 'cancelled automatically why reason system'),
('PAYMENT', 'How do I pay?',
 'You pay after the job is completed. On the booking screen, choose "Pay online" to pay by UPI or card on a secure Razorpay page, or pay the worker in cash and they confirm it in the app. Your receipt appears on the booking screen once paid.',
 'pay payment upi card cash gpay phonepe paytm online money பணம் கட்டணம் செலுத்து'),
('PAYMENT', 'Where is my receipt?',
 'Open the completed booking. Once it is paid, the receipt with its number, amount and payment method is shown there.',
 'receipt invoice bill ரசீது'),
('PRICING', 'How much does a service cost?',
 'Each service shows its price before you book. Some are charged per visit. Others are charged per hour: the hours are counted from when the worker starts to when the job is completed, rounded up, with a minimum of 1 hour.',
 'price cost charge rate fee how much per hour visit expensive விலை எவ்வளவு கட்டணம்'),
('REFUND', 'How do refunds work?',
 'Refunds are issued by the HomeFixr team after they look into the problem. An online payment is refunded to the same UPI account or card; how long it takes to show depends on your bank. For a cash payment the team arranges the refund with you. You can see refunded amounts on the booking''s receipt.',
 'refund money back return overcharged பணம் திரும்ப ரீஃபண்ட்'),
('SAFETY', 'What should I do if I feel unsafe?',
 'If you are in danger, call 112 now. Then use "Report a problem" or the SOS button on the booking so the HomeFixr team can act on it right away.',
 'unsafe danger emergency harass threat police sos abuse பாதுகாப்பு ஆபத்து'),
('SAFETY', 'Are workers verified?',
 'Every worker sends an ID document and is checked and approved by the HomeFixr team before they can take jobs. Workers only see your area when offered a job; they get your exact address after they accept.',
 'verified trust safe background check id police approved நம்பகம்'),
('ACCOUNT', 'How do I sign in or change my number?',
 'You sign in with your mobile number and a one-time code sent by SMS. To change your number, ask for help here and the HomeFixr team will do it for you.',
 'login sign in otp code number phone account change'),
('ACCOUNT', 'How do I rate a worker?',
 'After a job is completed, open the booking and give 1 to 5 stars, with an optional comment. Each booking can be rated once.',
 'rate rating review stars feedback worker மதிப்பீடு'),
('WORKER', 'How do I get paid as a worker?',
 'For online payments, HomeFixr keeps a commission and owes you the rest. For cash jobs you keep the cash and owe HomeFixr the commission. Your earnings screen shows the balance and every entry. HomeFixr pays you outside the app, for example by UPI, and records each payout there.',
 'earnings payout salary commission balance worker paid wallet சம்பளம் வருமானம்'),
('WORKER', 'How do I get more jobs?',
 'Go online from the home screen when you are free. Jobs are offered to online, approved workers whose service area covers the address, nearest first, so keep your service area and skills up to date and accept offers quickly.',
 'jobs offers online available more work worker வேலை');
