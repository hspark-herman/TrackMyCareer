# Track My Career

## Problem
I'm actively job hunting. I search LinkedIn, Indeed, and other job portals. The issue is that I often lose track of the jobs I've applied to: what the job description said, what URL it was listed at, what cover letter I submitted. And sometimes I plan to apply later, but by the time I remember, the deadline has already passed.

## Solution
Develop a personal job tracking portal where I can store job information, company details, application status, apply date, deadline, cover letter, and everything else I need for my records.

## User
- v1 is for a single user (me), running locally on my own computer. No login.
- Later, it could be opened to anyone who wants a simple but effective way to track both applied jobs and jobs they plan to apply to.

## Navigation
- A top bar on every page, from left to right: app icon (links to the dashboard), Dashboard, All jobs, Companies, Interviews, Notes, search, settings icon, and a "New job" button.
- The search box searches job title, company name, and notes, and shows the results on the All jobs page.
- The settings icon opens the Settings page.
- The UI language is Korean.

## Feature

### Dashboard
- Summary cards:
    - Total applied: all jobs with an `applied_date`, whatever their current status
    - Interviews: jobs with status `Interviewing`
    - Offers: jobs with status `Offer`
    - Rejected: jobs with status `Rejected`
    - Deadlines coming soon: `Saved` jobs with a deadline within the next 7 days, including today
- "Deadlines coming soon" list, so I never miss an application:
    - Contains exactly the jobs counted in the card
    - Each row shows the avatar, job title, company name, status badge, time left, and deadline
    - Nearest deadline first by default. The sort order can be changed
    - 5 per page
- "Upcoming interviews" list:
    - Contains interviews whose date and time have not passed, nearest first
    - Each row shows the avatar, the start of the job description, company name, job title, time left (down to the minute), and the interview date and time
    - The day is shown as today, tomorrow, the day after tomorrow, or a date
    - 5 per page
- "Add a new opportunity" row: paste a URL and open the New job page with the URL filled in. With no URL, it opens an empty form.
- When there are no jobs yet, show an empty state with a button to add the first job.

### All jobs page
- Lists all entries in a table, with 10 per page by default
- Columns: job (avatar, title, location), company, status, source, salary, applied date, deadline, time left
- Search by job title, company name, and notes
- Filter by status, with a count for each status
- Filter by company, source (only the ones in use), work type, and deadline (today, within 7 days, within 30 days, passed, none). The deadline filter covers every status, and a deadline earlier today is passed
- Filter by location as text, because `location` is free text
- A button resets these filters
- Sort by deadline, nearest or latest first
- Choose which columns are visible. The choice is remembered in the browser, and the archived list shares it
- Export the jobs that match the current search and filters, across all pages, as a CSV file. It has every short field, whatever columns are hidden, but not the job description, cover letter, or notes
- "Archived" filter, next to the status filters, with a count:
    - Lists only archived jobs, most recently archived first, with the archived date instead of the deadline and time left
    - Each row has a restore button. After restoring, show a message with an undo button
- "Drafts" filter, next to "Archived", with a count: lists the job drafts with what is still missing and when each was last saved. Each row has buttons to continue and to delete. See "Drafts"
- Empty optional values are shown as "–"

### Job detail page
- The top shows the avatar, job title, company name, status, location, and work type
- Shows a status pipeline: `Saved` → `Applied` → `Interviewing` → `Offer`
    - Completed steps, the current step, and the next step look different from each other
    - `Rejected` and `Withdrawn` are endings, not steps. They appear after the last step the job reached, and steps it never reached are not shown
    - `Saved`, `Applied`, and `Interviewing` jobs have a button that moves the job to the next step. After the change, show a message with an undo button
    - `Applied`, `Interviewing`, and `Offer` jobs have buttons to mark the job as `Rejected` or `Withdrawn`. A `Saved` job has neither, because nothing was submitted: archive or delete it instead
    - An ended job has a button to restore its status instead
    - A `Saved` job shows the time left until the deadline on the `Applied` step and next to the deadline
- Below the pipeline, five tabs. Overview is open by default:
    - Overview, in two columns:
        - Left: job description and cover letter (each with an edit button; the resume version is under the cover letter), then interviews and notes with their counts and add buttons
        - Right: application (status, applied date, deadline, job URL, source, salary), company (avatar, name, industry and the job's salary, about), and archive
        - Interviews are numbered from 01, oldest first. Each shows the title, date and time, and the time left (upcoming) or the time passed with its result (past). Past interviews show the review, upcoming ones the preparation notes
        - Notes are newest first. Each shows the date and time, how long ago it was written, and the note
    - Description: the full job description
    - Cover letter
    - Interviews, with the count in the tab: list, add, edit, and delete. Adding and editing open the interview form page
    - Notes, with the count in the tab: list, add, edit, and delete
- After adding, editing, or deleting an interview or note, stay on its tab
- Archive a job to hide it from the main views without deleting it. No confirmation, because it can be undone
- An archived job shows a notice at the top with a restore button, and the archive card is hidden

### Companies page
- The header shows the number of companies and of all jobs, with buttons to export the companies that match, with their figures, as CSV and to add a company
- Summary cards:
    - Companies: all companies, with how many were added this month
    - Active: companies with at least one job in progress (`Applied`, `Interviewing`, or `Offer`)
    - Interviewing: companies with a job in status `Interviewing`, and how many jobs that is
    - Average response: average days from `applied_date` to `first_response_date`, over the jobs that have both. "–" when there are none
- Search by company name
- Sort by recent activity (default), name, number of jobs, or nearest deadline
- Filters, which combine: has a job in progress, interviewing, deadline within 7 days, no jobs
- Card view (9 per page, default) or table view (10 per page). The choice is remembered in the browser
- Each company shows its avatar, name, industry, salary, number of jobs, number in progress, last activity, nearest deadline, and a bar with its jobs by status (offer, interviewing, applied, rejected, other)
- Add, edit, and delete a company. When adding one from this page, the "add a job after saving" box is checked: it opens the New job page with the company selected

### Company detail page
- Opens from a company name
- Shows the avatar, name, industry, number of jobs in progress, and last activity, with edit and delete buttons
- Cards for jobs, jobs in progress, interviews, and the nearest deadline
- Lists the company's jobs (with a button to add one), interviews, and notes
- Shows the about text, industry, salary, and the date it was added
- A company without jobs shows an empty state in each part

### Interviews page
- The next interview is shown large at the top: time left, time, duration, company, job, area of work, title, interviewer, and place, with buttons to join the meeting (only with a link) and to open the notes of the job
- Filters: upcoming (default), past, all, each with a count
- Search by company, job, interview type or title, area of work, and interviewer
- List view, grouped by date, or calendar view, by month
- Each row shows the time, duration, avatar, title, company, job, area of work, place, and interviewer. Upcoming rows show the days left, past rows the result
- Interview drafts are grouped at the top of the list in "upcoming" and "all". See "Drafts"
- The calendar button opens the calendar section of the Settings page

### Interview form
- A full page, used to add an interview from the Interviews page or from a job, and to edit one
- Round: job\*, type\* (recruiter call, technical, system design, portfolio, hiring manager, on-site or final), title\*, stage (for example 2 of 4)
- When: date\*, start time\*, duration\*, time zone. The default time zone comes from Settings
    - Shows the date and time in local time, and says whether the interview overlaps another one. An overlap is a warning and does not block saving
- Format: video, phone, or on-site. The field below it changes to meeting link, phone number, or address
- People: any number of interviewers, each with a name and an optional role. Pasting a LinkedIn profile URL fills in the name from the URL only. The profile page is never opened
- Prep: notes, a button that suggests topics from the job description (needs AI), reminders (24 hours, 1 hour, 10 minutes before), and adding it to Google Calendar (only when connected)
- A past interview also has, at the top: result (waiting, passed, failed), the date the result came, and a review. It has no reminders, overlap check, or topic suggestions
    - Passed: offers a button to add the next interview
    - Failed: offers a checkbox, off by default, that also sets the job to `Rejected`

### Notes page
- Lists the notes of all jobs, newest first by default
- Sort by newest, oldest, or company name; 10 per page
- Each row shows the note, job title, company name, and created date
- Clicking a note opens the Notes tab of its job, where it can be edited and deleted

### Managing jobs
- Add, edit, and delete jobs
- Add, edit, and delete a job's notes and interviews
- Deleting a job, note, interview, or company asks for confirmation first

### Job form
- One form for adding and editing
- Role: job title\*, company\* (pick one or create a new one), area of work (short text such as "payments"), job URL
    - A selected company shows how many other jobs it has
- Schedule: status, applied date, and deadline with a time. Each date is repeated in words, such as "9 days left"
    - `Withdrawn` is offered only when editing
- Details: source, salary (currency, minimum, maximum, per year), location, work type, resume version
- Content: job description in Markdown, with a formatting bar, a preview, and a character count, and the cover letter
    - "Create a draft" writes a cover letter from the job description (needs AI). It never replaces text without asking
- When adding, the form is saved as a draft while typing, and there is a "Save as draft" button. See "Drafts"
- When editing, nothing is saved until I press Save. Leaving with unsaved changes asks whether to save, discard, or keep editing

### Drafts
- A job or an interview that I started to add but did not save. It needs no field, not even a title
- Typing saves the same draft again; it does not create a new one
- Saving the job or interview turns the draft into it and removes the draft
- Drafts are not counted or shown anywhere except in their own list: not in the dashboard, other counts, companies, calendar, overlap check, or reminders
- Deleting a draft needs no confirmation. Show a message with an undo button instead
- Opening the form saves nothing. The first change does, or the "Save as draft" button
- Leaving the form asks nothing, because the draft is kept. Only when the draft cannot be saved does it ask, and keep the input in the browser
- A draft does not stop me from deleting its company, or from deleting or archiving its job. That field is then empty again
- Restoring a backup from before drafts existed removes all drafts, like everything else that is not in it. Only the settings stay as they are when the backup is older than them

### Settings page
- Every change is saved at once. There is no save button
- Display: start page (only when the app is first opened in a tab), first day of the week, time zone (only what a new interview starts with)
- Defaults for new entries: resume version, currency, interview duration. Existing entries do not change
- Notifications: browser permission, default interview reminders, and a reminder one day before the deadline of a `Saved` job. They appear only while the app is open in a browser. Each appears once, also with several tabs. Of several that were missed, only the latest appears, and only until the interview starts or the deadline passes. Saving an entry after the time of its reminder does not show that one
- Calendar: download upcoming interviews as an `.ics` file, without the notes. Importing it again updates the events; connect Google Calendar, and add new interviews to it automatically
- AI: on or off, and an API key. When off, the buttons that need AI are hidden. Says what is sent and that usage costs money
- Data: create a backup file, restore from one, export all jobs with archived ones as CSV, and delete everything (after typing "모두 삭제"; drafts are deleted too, and the settings stay)
    - Restoring replaces all data, so it asks for confirmation first, showing how many entries there are now and in the backup, and offers to back up first
    - The time of the last backup is remembered in the browser
    - Deleting everything requires typing "모두 삭제", and offers to back up first

### Empty, loading, and error states
- Loading: gray placeholders in the layout of the page, shown only when loading takes longer than about 0.3 seconds
- Loading failed: says that the server could not be reached and that the data is safe, with a retry button
- No results: names the search text and filters in use, with buttons to clear them
- Nothing coming up: the dashboard lists say so and suggest what to do. This is different from the empty dashboard, which is only for when there are no jobs
- Not found: separate pages for a job that does not exist and for an unknown address
- Invalid input: a summary at the top that links to each field, and a message under each field. A message disappears once its field is corrected
- Saving failed: the form stays as it is, its content is kept in the browser, and there is a retry button
- An action failed (such as restoring): a message at the bottom right with a retry button. The item keeps its earlier state

### Autofill from a job URL
- On the New job page, paste a job URL to fill in the form from the listing
- While loading, the form is locked and loading can be cancelled
- On success, the filled fields are marked and the fields that were not found are named. Nothing is saved until I press Save
- On failure, or after 10 seconds, the URL is kept and I fill in the rest by hand
- Only empty fields are filled. Anything I already typed is kept
- If the company does not exist yet, the "new company" dialog opens with the name filled in. No company is created automatically

## Application status
- `Saved`: plan to apply (default)
- `Applied`
- `Interviewing`
- `Offer`
- `Rejected`
- `Withdrawn`

## Rules
- Paste the full job description, because listings are often removed after they close.
- Warn when adding a job whose URL already exists, but still allow it. When editing a job, do not compare its URL with itself.
- A duplicate company name is an error and blocks saving.
- `Saved` jobs with a passed deadline stay in the list and are marked as expired. "Expired" is not a status.
- Deleting a job also deletes its notes and interviews.
- A company that has jobs cannot be deleted. Say how many jobs it has and link to them.
- The pipeline shows only the dates that are stored: `created_at` for `Saved`, `applied_date` for `Applied`, and the first interview for `Interviewing`. Other steps have no date.
- A deadline has a time, 23:59 unless I set one. It has passed only after that time.
- "Within the next 7 days" is counted in days: from now until the end of the seventh day.
- `first_response_date` is filled in with today's date when a job first moves from `Applied` to `Interviewing`, `Offer`, or `Rejected`. Undoing the change clears it. Jobs from before this field have none and are left out of the average.
- Salary is stored as numbers. Text from the old `salary_range` is kept and shown until a minimum or maximum is entered.
- A company's salary is not stored. It is the range of its jobs' salaries in the currency that most of these jobs use, and in KRW when there is a tie. The old `salary_range` text is not used.
- A company's nearest deadline is that of a `Saved` job whose deadline has not passed.
- A company's last activity is the latest change to the company, its jobs, interviews, or notes.
- Company names stay unique. A different company with the same name needs a distinguishing name, such as "라온마켓 (판교)".
- When the status changes to `Applied` and `applied_date` is empty, fill it with today's date, so the job is counted in "Total applied".
- Undoing a status change also clears an `applied_date` that was filled in by that change.
- Restoring an ended job sets it to `Interviewing` if it has interviews, `Applied` if it only has an `applied_date`, and `Saved` otherwise.
- The avatar shows the first letter of the job title. Its color is chosen from a fixed palette by job `id`, so a job has the same color on every page.
- Archiving does not change a job's status, notes, or interviews. Restoring a job brings it back as it was.
- Archived jobs are hidden from the dashboard lists, the All jobs list and its status counts, and the Interviews and Notes pages.
- "Total applied" still counts archived jobs, so cleaning up never shrinks my application record. The other dashboard cards leave them out.
- A company's job count includes archived jobs, so a company with only archived jobs cannot be deleted. The average response and the salary include them, too. The jobs in progress, the interviewing jobs, and the nearest deadline leave them out, and the bar shows them as "other".
- The company detail page lists archived jobs at the end with a mark, but not their interviews and notes.
- Until the All jobs page has its company filter (step 7), the number of jobs of a company and "see jobs" lead to the company detail page.
- The duplicate URL warning also checks archived jobs.
- Interview times are stored in local time (Asia/Seoul). A time entered in another time zone is converted when saving, and the chosen zone is kept so that the form can show it again.
- An interview is upcoming until `interview_at` passes, then past. This is calculated, not stored. A past interview without a result is shown as waiting.
- AI requests are sent only when I press the button, never automatically. The API key is stored on the server, is never returned by the API, and is not part of a backup.
- A backup holds everything except the API key and the Google connection. Restoring happens completely or not at all. A backup from an older version of the app can be restored; one from a newer version is refused.
- The autofill endpoint accepts only public `http` and `https` addresses. It must refuse local and private network addresses, including after a redirect.

## Data
Fields are required unless marked optional. Fields marked (new) are not in the database yet.

JOBS:
- id
- company_id
- job_title
- team (area of work, short text, optional)
- job_description (full text in Markdown, optional)
- job_url (optional)
- applied_status
- applied_date (optional)
- first_response_date (filled in automatically, optional)
- deadline (local date and time, optional; deadlines from before the time was added are set to 23:59)
- cover_letter (pasted text, optional)
- resume_version (name of the resume I sent, optional)
- source (LinkedIn, Indeed, etc., optional)
- location (optional)
- work_type (remote, hybrid, on-site, optional)
- salary_currency (KRW, USD, EUR, JPY), salary_min, salary_max (per year, optional)
- salary_range (old free text, only kept for existing jobs)
- archived_at (empty unless the job is archived)
- created_at
- updated_at

COMPANY:
- id
- company_name (unique)
- industry (short text, optional)
- about (optional)
- created_at, updated_at (existing companies: the earliest `created_at` of their jobs, otherwise the day of the migration)

INTERVIEWS (one job can have many interviews):
- id
- job_id
- interview_at (local date and time)
- title (existing interviews take their old `type` text, or "면접")
- type (one of the six types; empty only for interviews from before this change)
- stage, stage_total (optional; the form offers 1 to 4 of 4)
- duration_minutes (existing interviews are set to 60)
- time_zone
- format (video, phone, on-site)
- place (meeting link, phone number, or address, optional)
- prep_note, review (optional; they replace `summary`, which becomes the review of past interviews and the prep note of upcoming ones)
- result (passed, failed; empty means waiting) and result_date (optional)
- remind_24h, remind_1h, remind_10m
- calendar_event_id (only when added to Google Calendar) (new)
- created_at, updated_at (existing interviews: the day of the migration, and the `updated_at` of their job)

INTERVIEWERS (one interview can have many):
- id
- interview_id
- name
- role (optional)

NOTES (one job can have many notes):
- id
- job_id
- note
- created_at, updated_at (existing notes: their `created_at`)

DRAFTS:
- id
- kind (job or interview)
- content (the form values as JSON, because a draft may break every rule of the finished entry)
- created_at
- updated_at

SETTINGS (at most one row; without it, every setting has its default):
- start_page, week_start, time_zone, resume_version, salary_currency, interview_minutes
- remind_24h, remind_1h, remind_10m (what a new interview starts with), remind_deadline
- the API key (new)

## Tech stack
- Backend: Java 21, Spring Boot 4, Spring Data JPA, Maven
- Frontend: React, TypeScript, Vite, Tailwind CSS v4, shadcn/ui
- Database: PostgreSQL, installed locally (no Docker)
- The frontend talks to the backend through a REST API

## Build order
Done: interview date and time, `summary`, `industry`, `archived_at`, the dashboard, the Job detail page (all before step 1), and steps 1 to 8. The step numbers stay the same, because other notes refer to them.

1. Done: backup and restore, and the Settings page with only that part
2. Done: the database fields for jobs and companies, the All jobs page, and the job form, without drafts, filters, and AI. The database fields for interviews come with step 4
3. Done: loading, empty, and error states, as shared components that the later pages reuse
4. Done: the database fields for interviews, except the calendar event (11), the Interviews page, and the interview form with results, without drafts
5. Done: Companies, company detail, and Notes pages
6. Done: drafts of jobs and interviews
7. Done: extra filters, column choice, and CSV export
8. Done: settings for display, defaults, and notifications, the reminders, the `.ics` download, and deleting everything
9. Autofill from a job URL. Many job portals block automated access or require a login, so everything else must work without it
10. AI: cover letter drafts and topic suggestions. It needs an outside service that costs money
11. Google Calendar. It needs an app registered with Google and a sign-in

## Out of scope for v1
- Login and multiple users
- Hosting and mobile access. Narrow windows must stay usable, but there is no separate mobile design
- Email reminders, and push reminders while the app is closed
- File uploads
- Importing jobs in bulk or on a schedule, and a browser extension
- Advanced analytics
- Status change history
- Dark mode
- Filtering or sorting by salary
