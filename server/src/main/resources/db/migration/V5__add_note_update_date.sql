-- Changing a note is activity of its company, like every other change.
ALTER TABLE notes ADD COLUMN updated_at TIMESTAMPTZ NOT NULL DEFAULT now();
UPDATE notes SET updated_at = created_at;

-- V4 dated the interviews from before it to the day of that change. They count as old as the last change to their job
-- instead. Without a type and a format, they have not been edited since: the form asks for both.
UPDATE interviews i
SET updated_at = j.updated_at
FROM jobs j
WHERE j.id = i.job_id AND i.type IS NULL AND i.format IS NULL AND i.updated_at = i.created_at;
