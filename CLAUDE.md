# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Current state

Both applications are scaffolded. On the server, the `company`, `job`, `interview`, `note`, and `draft` CRUD APIs, the figures of a company, the job list (search, filters, sort, pagination), the CSV files of jobs and companies, the dashboard, the settings, and backup and restore are implemented; use them as the pattern for new features. On the frontend, the top bar, the dashboard, all jobs with its filters, column choice, and CSV export, the job form with its drafts, job detail (tabs, status pipeline, archiving), the Interviews page (list and calendar), the interview form with its drafts, the Companies page (cards and table), company detail, the Notes page, and the settings page (화면, 입력 기본값, 알림, 캘린더, and 데이터) follow the current mockups. Parts of them that belong to a later step are left out instead of being shown without a function: autofill (9), cover letter drafts and topic suggestions (10), and Google Calendar (11). `project-scope.md` is the source of truth for features, rules, data model, and what is out of scope for v1. Read it before designing or implementing anything.

The mockups are ahead of the code. "Build order" in `project-scope.md` lists what is still to build and in which order, and its "Data" section marks the fields that are not in the database yet with (new). Add a page to the top bar (`AppLayout`) together with the page itself.

When a step is finished, update "Build order", remove its (new) marks, and correct this file.

## Commands

### Server Build & Test

Run in `server/`. Maven is not installed globally, so use the wrapper: `./mvnw.cmd` in PowerShell, `./mvnw` in Git Bash.

- Run: `./mvnw.cmd spring-boot:run` (port 8080)
- Run with dummy data: `./mvnw.cmd spring-boot:run "-Dspring-boot.run.profiles=dev"`
- Compile without a database: `./mvnw.cmd test-compile`
- All tests: `./mvnw.cmd test`
- Single test class: `./mvnw.cmd test "-Dtest=com.trackmycareer.server.ServerApplicationTests"` (append `#contextLoads` for one method). Keep the quotes in PowerShell. `--tests` is a Gradle option and fails with Maven.

Running the backend and its `@SpringBootTest` and `@DataJpaTest` tests requires PostgreSQL. The connection comes from `DB_URL` (default `jdbc:postgresql://localhost:5433/trackmycareer`), `DB_USERNAME` (default `postgres`), and `DB_PASSWORD` (no default), all read in `server/src/main/resources/application.yml`.

### Frontend

Run in `frontend/`.

- Run: `npm run dev`
- Type-check and build: `npm run build`
- Lint: `npm run lint`
- All tests: `npm test` (`npm run test:watch` reruns them on changes)
- Single test file: `npm test -- src/features/jobs/JobForm.test.tsx` (add `-t "part of the test name"` for one test)

Frontend tests use Vitest, Testing Library, and jsdom, and need neither the backend nor a database. Test files sit next to the code. Page tests open the whole app with `renderApp(path)` against the in-memory API in `src/test/fakeApi.ts`, which has to follow changes to the real API. It does not validate input, so use `server.use` with `problem()` to test error responses. Today is always 30 December 2026 in tests; use `day(offset)` for dates. Pick a dropdown option with `selectOption` and a date with `selectDate`, both from `src/test/`, since neither control is native. jsdom does no layout, so check appearance in a browser.

## Structure

- `server/src/main/java/com/trackmycareer/server/` holds `ServerApplication`. Package new code under it by feature (`job`, `company`, `interview`, `note`, `draft`, `dashboard`, `settings`, `backup`), with shared code in `common`. Inside each feature, use one subpackage per layer: `controller`, `service`, `repository`, `domain` (entities and enums), and `dto` (for example `job/service/JobService`). Tests mirror the same packages.
- Flyway migrations go in `server/src/main/resources/db/migration/`, named `V<number>__<description>.sql` (for example `V1__create_company_table.sql`).
- Dummy data lives in `server/src/main/resources/db/seed/`, in repeatable migrations that only the `dev` profile runs: `R__insert_dummy_data.sql`, and `R__insert_dummy_data_for_added_fields.sql` for the fields added since V2 (archived jobs, teams, currencies, time zones, reminders). Unlike versioned migrations they may be edited; Flyway then runs the changed file again and adds only the jobs that are missing. When a schema change affects their tables, update them too. Never put sample data in `db/migration/`.
- `frontend/src/features/` holds feature code, `components/ui/` is for shadcn/ui components, and `lib/` is for shared helpers. `@/` maps to `src/`.
- The Vite dev server proxies `/api` to port 8080, so backend endpoints should start with `/api`.
- The frontend uses Node 26 (LTS). When upgrading Node, run the tests before changing anything else: `vitest` and `jsdom` have to support the new version (Vitest 3 with jsdom 26 fails on Node 26 because `fetch` rejects jsdom's `AbortSignal`).
- shadcn/ui is set up by hand (`components.json`, theme tokens in `src/index.css`). Add components to `components/ui/` manually and restyle them to the mockups. Build screens from these components instead of native controls. `components/Icon` draws line icons, and `components/JobAvatar` is the only avatar for jobs: it picks the color by job `id` (companies use it with theirs). `components/Card` is the titled box of the detail pages, and `components/SummaryCard` is a figure at the top of a page. Use `components/OptionSelect` for dropdowns, which wraps `ui/select` and allows an empty choice, and `components/DatePicker` for dates, which the mockups still show as native inputs.
- Routes are defined in `src/routes.tsx` with a React Router data router, which `useBlocker` needs, and share `components/layout/AppLayout`. Load data with the `useApiGet` hook in `lib/`, built on `lib/api.ts`, which turns `ProblemDetail` errors into an `ApiError` with a message that can be shown to the user. Forms leave validation to the server and show its `errors` (`ApiError.errors`, keyed by field) under each `Field`; do not repeat those rules in the client. `JobForm` and `InterviewForm` each serve both the add and the edit page. They are built on `lib/useEditForm` (values, errors, kept input, and the question before unsaved changes are lost) and `components/EditForm` (sections and the save bar); use both for the next full-page form. Job descriptions are Markdown: write them with `components/MarkdownEditor` and show them with `components/Markdown`, which keeps line breaks and shows HTML as text. Cover letters and notes are plain text. Interviews and notes share `components/RecordSection`, which opens a dialog for notes and links to the form page for interviews. `components/RecordMenu` is the menu to edit or delete one of them in any list. Besides that, small dialog forms use `lib/useSave`, buttons that stay on the page use `lib/useAction`, and every delete goes through `components/DeleteDialog`, whose `blocked` says why something cannot be deleted. Parse API dates with `lib/date.ts`, since `new Date("yyyy-MM-dd")` reads them as UTC. `interviewAt` and `deadline` are local time without a time zone. The Interviews page loads every interview at once (`GET /api/interviews` without a `jobId`) and filters them in the browser. The Companies page does the same with `GET /api/companies`, which returns every figure of a company (`CompanyFigures` on the server); company detail reads `GET /api/companies/{id}/jobs`, and the interviews and notes by `companyId`. The Notes page loads every note (`GET /api/notes` without a parameter) in the same way. A form that adds something saves drafts with the `draft` option of `useEditForm` (`lib/useDraft`), and its page finds the draft in the address with `lib/useDraftPage`, whose `formId` has to be the key of the form, and loads it with `components/DraftGate`. Lists of drafts delete and undo with `lib/useDraftDeletion`. Read the content of a draft with `fillIn`, since an older version of the app may have written it. `CompanyForm` is the form of every company dialog. `lib/useSettings` gives every page the settings, which `components/layout/SettingsProvider` loads once. Its `save` shows a change at once and takes it back if saving fails. A form that starts with a setting has to wait while `isPending`, and puts it in its `initialValues`, so that an untouched form is not saved as a draft. `StartPage` opens the chosen page once per tab. A section of the settings page is a `SettingsSection` with a `SettingsRow` for each action. `features/reminders/ReminderWatch` checks `GET /api/dashboard` every minute and shows what `reminders.ts` finds due as a browser notification. `shownReminders.ts` keeps in the browser which ones were shown; a form that saves an interview or a deadline remembers the one that is already due. `/jobs/new?companyId=` opens the job form with a company selected. `components/ExportButton` with `lib/useCsvExport` saves a list as CSV. Since the Companies page searches in the browser, it sends the ids of the companies it found. `components/SortSelect` chooses the order of a page's list. The filters of the job list are in its URL (`useJobListParams`), and their choices come from `useJobFilterOptions`: the sources are the ones in use (`GET /api/jobs/sources`), since a source is free text. `useJobColumns` keeps the hidden columns in the browser, for the list and the archive together. `lib/useTypedText` is for a text field that filters while typing. `components/SearchBox` is the search field of a page, and the one in the top bar (`HeaderSearch`) filters the job list while typing, and opens the list on Enter from any other page.
- `UI Designs/v1/` holds the current UI mockups. See "UI design" below before building any screen.

## Architecture

A personal job application tracker for a single user, running locally. It has two separate applications that communicate through a REST API:

- **Backend:** Java 21, Spring Boot 4, Spring Data JPA, built with Maven
- **Frontend:** React, TypeScript, Vite, Tailwind CSS v4, shadcn/ui
- **Database:** PostgreSQL installed directly on the machine. Do not introduce Docker or Docker Compose.
- **Migrations:** Flyway, run automatically when the backend starts. Make every schema change in a new migration; never edit one that has already been applied, and do not use Hibernate `ddl-auto` to create or update tables.

`Job` is the central entity: each job belongs to one company and has many interviews and many notes.

### Server layers

The server follows the Spring Boot MVC structure. Dependencies go in one direction only: `Controller -> Service -> Repository -> Entity`.

- **Controller:** Handles HTTP requests and responses, DTO binding, and validation. Calls services only, never a repository.
- **Service:** Holds business logic and transaction boundaries (`@Transactional`). Converts between entities and DTOs.
- **Repository:** Spring Data JPA interfaces for data access only, with no business logic.
- **Entity:** JPA-mapped domain model. Does not depend on any layer above it or on DTOs.

Conventions:

- Follow the package layout in `server/docs/directory.txt`. Read it before adding a class or package, and update it in the same change if the layout changes.
- Controllers never accept or return entities, including inside a `List`, `Page`, or `ResponseEntity`. Use a request DTO for input and a response DTO for output; services take and return DTOs, so entities never reach a controller.
- Use constructor injection only, with Lombok `@RequiredArgsConstructor` and `private final` fields. Field injection (`@Autowired` or `@Value` on a field) is not allowed in application code.
- Services are `@Transactional(readOnly = true)` at class level, so every method that writes needs its own `@Transactional`.
- Controllers map to plural paths: `/api/jobs`, `/api/companies`, `/api/interviews`, `/api/notes`, `/api/drafts`. The dashboard, the backup, and the settings are single resources at `/api/dashboard`, `/api/backup`, and `/api/settings`. `DELETE /api/data?confirmation=` deletes everything except the settings.
- For errors, throw `BadRequestException` (400), `ResourceNotFoundException` (404), or `ConflictException` (409) from the service. `common/GlobalExceptionHandler` turns them, and validation failures (400), into `ProblemDetail` responses. Every message a client can see is a Korean sentence that explains the reason: give each DTO constraint its own `message`, and never expose class names or exception messages from libraries.
- Return CSV files with `common/CsvFile`, which keeps Excel from running text as a formula, and `common/CsvResponse`. Other text files use `common/FileResponse`. `InterviewCalendar` writes the `.ics` file: keep the UID of an interview stable, and leave notes out. Their columns are in `JobCsv` and `CompanyCsv`, and the labels of enum values in `getLabel`, which has to match the labels in the frontend. `GET /api/jobs/export` takes the parameters of the list, and `/api/jobs/export/all` has every job with archived ones.
- Return paged lists as `common/PageResponse`, not Spring's `Page`.
- Write tests with JUnit Jupiter and AssertJ. Test services with Mockito unit tests (no Spring context) and controllers with `@WebMvcTest`. Test non-trivial repository queries with `@DataJpaTest` against PostgreSQL (`@AutoConfigureTestDatabase(replace = NONE)`); tables may already hold real data, so never assume they are empty.
- Do not bend production code just to make a test pass. If a test fails, find out whether the code or the test is wrong, and fix that.

### Backup and restore

A backup is a JSON file with the rows of every table in `BackupRepository.TABLES` and the Flyway version they come from. It uses SQL instead of JPA, so ids and timestamps stay exact. `RestoreService` loads the rows into a temporary schema (`<schema>_restore`) at the version of the backup, lets Flyway upgrade that schema, and only then replaces the real rows in one transaction.

- A migration that adds a table must also add it to `TABLES`, parent tables first. `BackupRestoreTests` fails until then. A table or column with a secret has to be left out on purpose, which the export, `fillStage`, and that test do not support yet.
- `replaceRows` expects an `id` identity column in every table.
- `settings` has at most one row, with the id 1. It only exists once something was changed, so a migration must not insert it. A backup from before V7 has no settings, and restoring it keeps the current ones.
- Migrations must work in any schema: never write `public.` in them. They also run on the rows of old backups, so convert existing data instead of assuming that a table is empty.
- The page counts the rows of a backup by table name (`frontend/src/features/settings/backup.ts`), so follow renamed tables there.
- Tests that restore replace all data. Run them in a schema of their own, as `BackupRestoreTests` does, never in `public`.

- `DataDeletionService` deletes the rows of every table in `TABLES` except the settings. Its tests, like those that restore, never run in `public`.

### UI design

The mockups in `UI Designs/v1/` are the source of truth for how the frontend looks and for its Korean text. `project-scope.md` still decides behavior and what is in v1. Before building a screen, read its `.dc.html` file and match its layout, spacing, colors, and wording. They are also at https://claude.ai/artifact/E1DfjWYzK1neBrXEA6hhHR, on the page "Track My Career v1".

| Screen | Files |
| --- | --- |
| Dashboard | `DashboardMockup`, `EmptyDashboard` |
| All jobs | `AllJobs`, `AllJobsArchived`, `AllJobsDrafts`, `EmptyJobs` |
| Job detail, by status | `JobSaved`, `JobApplied`, `JobDetail` (interviewing), `JobOffer`, `JobRejected`, `JobWithdrawn`, `JobArchived` |
| Job detail, other tabs | `JobDetailDescription`, `JobDetailCover`, `JobDetailInterviews`, `JobDetailNotes` |
| Job form | `AddJob`, `EditJob`, `AutofillLoading`, `AutofillSuccess`, `AutofillFailed` |
| Dialogs over the job form | `AddCompany`, `AddCompanyDuplicate`, `EditJobLeave` |
| Dialogs over job detail | `DeleteInterview`, `AddNote`, `EditNote`, `DeleteNote`, `DeleteJob` |
| Companies | `Companies` (cards), `CompaniesTable`, `CompanyDetail`, `CompanyDetailEmpty`, `AddCompanyFromList`, `EditCompany`, `DeleteCompany`, `DeleteCompanyBlocked` |
| Interviews | `Interviews` (list and drafts), `InterviewsPast`, `InterviewsCalendar` |
| Interview form | `ScheduleInterview` (from Interviews), `AddInterview` (from a job, with an overlap), `EditInterview`, `EditInterviewPast` (with a result), `InterviewDraft` |
| Notes | `Notes` |
| Settings | `Settings`, `SettingsDelete` |
| Loading | `DashboardLoading`, `AllJobsLoading` |
| Errors | `ServerError`, `JobNotFound`, `PageNotFound`, `AddJobErrors`, `AddJobSaveFailed`, `ActionFailed` |
| No content | `DashboardQuiet`, `AllJobsNoResults` |

Ignore the files directly in `UI Designs/`. They are older designs.

Turning mockups into code:

- The files are static references with inline styles and sample data. Rebuild them with React, Tailwind, and shadcn/ui; do not copy their markup, import `_runtime/`, or edit them. Many of them switch between states with a script, so read every `<sc-if>` branch and the script. A file under 1 KB only opens another mockup in a given state, named in its `<dc-import>`. The scripts show the intended behavior with sample data; they are not code to port. Their "today" is 30 December 2026.
- Use the theme tokens in `frontend/src/index.css` instead of repeating hex codes. The blue accent is `brand`; `accent` is shadcn/ui's gray hover background. The shared values are:
  - Font: Geist, then Noto Sans KR; 14px base; `word-break: keep-all`
  - Text `#0a0a0a`, secondary text `#666666`, dividers, cards, and button borders `#e5e5e5`, input borders `#d4d4d4`
  - Accent `#155dfc`, destructive and error `#c10007`, warning `#8a3b00`
  - Primary buttons are near-black (`#171717`), not blue. Buttons and inputs are 36px high (small buttons 32px) with an 8px radius. Cards have a 14px radius and a small shadow. Dialogs are at most 460px wide. Forms with a save bar keep it at the bottom of the window (`position: sticky`).
- Keep the accessibility markup shown in the mockups (`aria-current`, `aria-pressed`, `aria-sort`, `role="alertdialog"` for deletes, labels on icon buttons).

Labels for API enum values:

| `ApplicationStatus` | Label | Dot |
| --- | --- | --- |
| `SAVED` | 저장 | `#a8cbff` |
| `APPLIED` | 지원 완료 | `#6b9dff` |
| `INTERVIEWING` | 면접 진행 | `#155dfc` |
| `OFFER` | 오퍼 | `#0a0a0a` |
| `REJECTED` | 불합격 | `#c4c4c4` |
| `WITHDRAWN` | 지원 취소 | `#737373` |

Three places use other colors: the badge on job detail shows 오퍼 in `#007a55` and 불합격 in `#c10007` (`StatusBadge` without `inList`), the status buttons in the job form show 오퍼 in `#007a55` and 불합격 in `#e5484d`, and the bars on the company pages use 오퍼 `#007a55`, 면접 `#155dfc`, 지원 `#8ab4ff`, 불합격 `#e5484d`, and `#d4d4d4` for the rest.

Interview types: 채용 담당자 통화, 기술, 시스템 설계, 포트폴리오, 실무 책임자, 현장·최종. Interview results: 통과 (green), 탈락 (red), 결과 대기 (amber; 대기 in the form).

`WorkType`: `REMOTE` 원격, `HYBRID` 하이브리드, `ON_SITE` 사무실 출근. An expired job shows a gray 만료 badge; a deadline today shows 오늘 in red, and later ones show D-n.

The all jobs mockup sorts by deadline ascending, but the API defaults to `createdAt,desc`, so send `sort=deadline,asc`. API page numbers start at 0, while the page number in the browser URL starts at 1.

Status filter tab counts come from `GET /api/jobs/status-counts`. Pass it the same `search` and filters as the list (`JobFilterRequest`), so the tabs match the results. Archived jobs are only in its `archived` number. Show the empty dashboard only when `totalJobs` is 0; the other counts can all be 0 while jobs exist.

If a mockup needs data the API does not return, extend the API; do not hardcode values or silently drop the element.

The loading, error, and no-content mockups show one page each. Reuse the shared components on every page with other wording: `components/Loading` around `ui/skeleton` placeholders (it waits 0.3 seconds), `LoadError` for a page and `ErrorNotice` for a part of one, and `StatePanel` for not found and no results. `useApiGet` returns an `ApiError`, whose `isUnreachable` tells a missing server from an error that the server sent. A button that stays on the page passes its texts to `run` of `useAction` and shows `components/FailureToast`, never together with `UndoToast` or `components/DoneToast`, which says what was done when nothing can be undone; dialogs show their errors inside. `components/FormNotices` holds the messages of the full-page forms. After saving failed for another reason than the input, `lib/unsavedInput` keeps the values in `localStorage`, one place for a new job or interview and one for each existing one and each draft, and the form offers them when it is opened again. This is not a draft: a form with drafts uses it only while the server cannot save the draft. There are no mockups for mobile or dark mode.

## Domain rules that are easy to get wrong

- "Total applied" counts every job with an `applied_date`, whatever its status. The Interviews, Offers, and Rejected cards count by current status only.
- "Deadlines coming soon" includes only `Saved` jobs with a deadline from today through the next 7 days. The dashboard card and list must use the same criteria.
- The deadline filter of the job list covers every status, unlike "Deadlines coming soon". Its periods start now, so a deadline earlier today is "passed" and not "today".
- "Expired" is not a status. It is derived from a `Saved` job whose deadline has passed.
- A deadline is a local date and time, and its own minute still counts. A deadline earlier today is expired: it shows 만료, not 오늘, and is not "coming soon". Use the `expired` value of the API instead of comparing days. 23:59 stands for the end of the day and is not shown.
- Salary is an amount per year in `salary_min` and `salary_max`. `salary_range` is old text that can no longer be entered, and is shown only while there is no amount, so always show a salary with `formatSalary`.
- `first_response_date` is set once, when a job moves from `APPLIED` to `INTERVIEWING`, `OFFER`, or `REJECTED`. `WITHDRAWN` is not an answer.
- Drafts are not jobs or interviews. They are in their own table, so that no count, list, or search has to exclude them. `POST /api/jobs?draftId=` and `POST /api/interviews?draftId=` remove the draft in the same transaction. The server does not check the content of a draft, which can name a company or a job that was deleted.
- A past interview without a result is "waiting". Do not store that value: leave `result` empty.
- An overlap between interviews (`GET /api/interviews/overlaps`, which ignores archived jobs) is a warning, like a duplicate URL, and must not block saving.
- A company's last activity is the latest `updated_at` of the company, its jobs, interviews, and notes, so every change has to update one of them. Setting the interviewers does it by hand.
- A company's jobs in progress, interviewing jobs, status bar, and nearest deadline leave out archived jobs; its number of jobs, average response, and salary include them. The salary covers only the currency of most of its jobs (KRW on a tie).
- Marking an interview as failed does not change the job's status unless I check the box for it.
- Reminders are only for interviews that have not started and for `Saved` jobs before their deadline, never for archived jobs. Interviews from before V8 have none.
- The time zone in the settings is only what a new interview starts with. Times are always shown in Seoul time.
- The AI key must never appear in a response, a log, or a backup. Once there is one (step 10), `GET /api/settings` says only whether a key is set.
- A duplicate `job_url` triggers a warning but must not block saving, so do not put a unique constraint on it. `company_name` is unique.
- When a job becomes `APPLIED` without an `applied_date`, the server fills in today. If the date is removed later, it stays empty.
- To change only the status, use `PUT /api/jobs/{id}/status`. Unlike `PUT /api/jobs/{id}`, it saves the status, `appliedDate`, and `firstResponseDate` exactly as given, so that the detail page can undo a change by sending the earlier values. The page itself fills in today for both dates.
- "Archived" is not a status. It is `archived_at`, and archiving changes nothing else about the job. To undo restoring a job, send its earlier `archivedAt` with `PUT /api/jobs/{id}/archive`; without it the job is archived now. Archived jobs are left out of the job list and its status counts, the dashboard lists and cards, and the interview and note lists. Only company detail lists them, at the end and marked 보관됨. "Total applied", `totalJobs`, the number of jobs per company, the check before deleting a company, and the duplicate URL warning still include them.
- An interview is "upcoming" until its date and time have passed, not until the end of the day. `interview_at` is local time without a time zone. Interviews from before V2 were set to 09:00. Requests send the time as entered (`enteredAt`) with its `timeZone`; the server converts it to `interviewAt` in Asia/Seoul and returns both. Compare, sort, and show `interviewAt`.
- Interviews from before V4 have no `type` and no `format`. Handle both as missing when showing them; the form asks for them at the next edit.
- `Rejected` and `Withdrawn` are endings, not pipeline steps. There is no status history, so show dates only for `Saved` (`created_at`), `Applied` (`applied_date`), and `Interviewing` (first interview).
- Restoring an ended job sets `Interviewing` if it has interviews, `Applied` if it only has an `applied_date`, and `Saved` otherwise.
- Job search covers company name and notes as well as job title, so it spans three tables. Notes are one-to-many, so make sure a job with several matching notes appears only once and does not skew pagination.
