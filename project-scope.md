# Track My Career

## Problem
I'm actively job hunting. I search LinkedIn, Indeed, and other job portals. The issue is that I often lose track of the jobs I've applied to: what the job description said, what URL it was listed at, what cover letter I submitted. And sometimes I plan to apply later, but by the time I remember, the deadline has already passed.

## Solution
Develop a personal job tracking portal where I can store job information, company details, application status, apply date, deadline, cover letter, and everything else I need for my records.

## User
- v1 is for a single user (me), running locally on my own computer. No login.
- Later, it could be opened to anyone who wants a simple but effective way to track both applied jobs and jobs they plan to apply to.

## Feature

### Dashboard
- Summary cards:
    - Total applied: all jobs with an `applied_date`, whatever their current status
    - Interviews: jobs with status `Interviewing`
    - Offers: jobs with status `Offer`
    - Rejected: jobs with status `Rejected`
    - Deadlines coming soon: `Saved` jobs with a deadline within the next 7 days, including today
- A list of the jobs counted in "Deadlines coming soon", nearest deadline first, so I never miss an application.

### All jobs page
- Lists all entries, with 10 per page by default
- Search by job title, company name, and notes
- Filter by status
- Sort by deadline

### Job detail page
- Shows the full job description, job URL, company details, cover letter, interviews, and notes

### Managing jobs
- Add, edit, and delete jobs
- Add, edit, and delete a job's notes and interviews
- When adding a job, pick an existing company or create a new one

## Application status
- `Saved`: plan to apply (default)
- `Applied`
- `Interviewing`
- `Offer`
- `Rejected`
- `Withdrawn`

## Rules
- Paste the full job description, because listings are often removed after they close.
- Warn when adding a job whose URL already exists, but still allow it.
- `Saved` jobs with a passed deadline stay in the list and are marked as expired.
- Deleting a job also deletes its notes and interviews.

## Data
Fields are required unless marked optional.

JOBS:
    - id
    - company_id
    - job_title
    - job_description (full text, optional)
    - job_url (optional)
    - applied_status
    - applied_date (optional)
    - deadline (optional)
    - cover_letter (pasted text, optional)
    - resume_version (name of the resume I sent, optional)
    - source (LinkedIn, Indeed, etc., optional)
    - location (optional)
    - work_type (remote, hybrid, on-site, optional)
    - salary_range (optional)
    - created_at
    - updated_at

COMPANY:
    - id
    - company_name (unique)
    - about (optional)

INTERVIEWS (one job can have many interviews):
    - id
    - job_id
    - date
    - type (phone, technical, final, etc., optional)

NOTES (one job can have many notes):
    - id
    - job_id
    - note
    - created_at

## Tech stack
- Backend: Java 21, Spring Boot 4, Spring Data JPA, Maven
- Frontend: React, TypeScript, Vite, Tailwind CSS v4, shadcn/ui
- Database: PostgreSQL, installed locally (no Docker)
- The frontend talks to the backend through a REST API

## Out of scope for v1
- Login and multiple users
- Hosting and mobile access
- Email or push reminders
- File uploads
- Automatic job import and browser extension
- Advanced analytics
