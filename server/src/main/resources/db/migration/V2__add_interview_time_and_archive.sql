-- Interviews recorded before this migration have no time, so they are set to 09:00 on their date.
-- The time is local and has no time zone, because the app runs on one computer.
ALTER TABLE interviews RENAME COLUMN date TO interview_at;
ALTER TABLE interviews ALTER COLUMN interview_at TYPE TIMESTAMP USING interview_at + TIME '09:00';
ALTER TABLE interviews ADD COLUMN summary TEXT;

ALTER TABLE company ADD COLUMN industry VARCHAR(255);

-- NULL unless the job is archived. Archiving is not a status, so it does not change applied_status.
ALTER TABLE jobs ADD COLUMN archived_at TIMESTAMPTZ;
