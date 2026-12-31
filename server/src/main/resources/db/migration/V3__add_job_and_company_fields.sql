-- A deadline has a time. Existing ones last until the end of their day.
ALTER TABLE jobs ALTER COLUMN deadline TYPE TIMESTAMP USING deadline + TIME '23:59';

ALTER TABLE jobs ADD COLUMN team VARCHAR(255);

-- When the company first answered an application. Not known for existing jobs.
ALTER TABLE jobs ADD COLUMN first_response_date DATE;

-- Per year. salary_range keeps the old text of existing jobs, which is not converted because it can say anything.
ALTER TABLE jobs ADD COLUMN salary_currency VARCHAR(3);
ALTER TABLE jobs ADD COLUMN salary_min BIGINT;
ALTER TABLE jobs ADD COLUMN salary_max BIGINT;
ALTER TABLE jobs ADD CONSTRAINT ck_jobs_salary_currency CHECK (salary_currency IN ('KRW', 'USD', 'EUR', 'JPY'));
ALTER TABLE jobs ADD CONSTRAINT ck_jobs_salary CHECK (
    salary_min > 0 AND salary_max > 0 AND salary_min <= salary_max
);
ALTER TABLE jobs ADD CONSTRAINT ck_jobs_salary_has_currency CHECK (
    salary_currency IS NOT NULL OR (salary_min IS NULL AND salary_max IS NULL)
);

-- An existing company is as old as its oldest job.
ALTER TABLE company ADD COLUMN created_at TIMESTAMPTZ NOT NULL DEFAULT now();
UPDATE company c
SET created_at = j.first_created_at
FROM (SELECT company_id, min(created_at) AS first_created_at FROM jobs GROUP BY company_id) j
WHERE j.company_id = c.id;
ALTER TABLE company ADD COLUMN updated_at TIMESTAMPTZ NOT NULL DEFAULT now();
UPDATE company SET updated_at = created_at;
