-- Interviews that were planned before there were reminders do not start to remind on their own.
ALTER TABLE interviews
    ADD COLUMN remind_24h BOOLEAN NOT NULL DEFAULT FALSE,
    ADD COLUMN remind_1h BOOLEAN NOT NULL DEFAULT FALSE,
    ADD COLUMN remind_10m BOOLEAN NOT NULL DEFAULT FALSE;

-- What a new interview starts with, and whether to remind of deadlines.
ALTER TABLE settings
    ADD COLUMN remind_24h BOOLEAN NOT NULL DEFAULT TRUE,
    ADD COLUMN remind_1h BOOLEAN NOT NULL DEFAULT TRUE,
    ADD COLUMN remind_10m BOOLEAN NOT NULL DEFAULT FALSE,
    ADD COLUMN remind_deadline BOOLEAN NOT NULL DEFAULT TRUE;
