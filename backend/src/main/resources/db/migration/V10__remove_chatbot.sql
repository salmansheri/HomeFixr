-- The AI support chatbot is removed. Support keeps tickets ("Report a problem", SOS), the admin
-- inbox and the knowledge base, which users now see only as FAQs.

-- Former chatbot hand-offs stay as ordinary reports; their chat transcripts are dropped below.
UPDATE support_tickets SET source = 'REPORT' WHERE source = 'CHATBOT';
ALTER TABLE support_tickets DROP CONSTRAINT support_tickets_source_check;
ALTER TABLE support_tickets ADD CONSTRAINT support_tickets_source_check CHECK (source IN ('REPORT', 'SOS'));
ALTER TABLE support_tickets DROP COLUMN conversation_id;

DROP TABLE unanswered_questions;
DROP TABLE chat_messages;
DROP TABLE chat_conversations;

-- Keywords only helped the chatbot match questions to articles.
ALTER TABLE kb_articles DROP COLUMN keywords;
