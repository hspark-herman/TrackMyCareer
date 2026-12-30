# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Current state

Both applications are scaffolded. On the server, the `company`, `job`, `interview`, and `note` CRUD APIs, the job list (search, status filter, sort, pagination), and the dashboard are implemented; use them as the pattern for new features. On the frontend, every v1 screen is implemented: the dashboard, all jobs, job detail (with interviews and notes), and adding and editing a job. `project-scope.md` is the source of truth for features, rules, data model, and what is out of scope for v1. Read it before designing or implementing anything.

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

- `server/src/main/java/com/trackmycareer/server/` holds `ServerApplication`. Package new code under it by feature (`job`, `company`, `interview`, `note`, `dashboard`), with shared code in `common`. Inside each feature, use one subpackage per layer: `controller`, `service`, `repository`, `domain` (entities and enums), and `dto` (for example `job/service/JobService`). Tests mirror the same packages.
- Flyway migrations go in `server/src/main/resources/db/migration/`, named `V<number>__<description>.sql` (for example `V1__create_company_table.sql`).
- Dummy data lives in `server/src/main/resources/db/seed/R__insert_dummy_data.sql`, a repeatable migration that only the `dev` profile runs. Unlike versioned migrations it may be edited; Flyway then runs it again and adds only the jobs that are missing. When a schema change affects its tables, update it too. Never put sample data in `db/migration/`.
- `frontend/src/features/` holds feature code, `components/ui/` is for shadcn/ui components, and `lib/` is for shared helpers. `@/` maps to `src/`.
- The Vite dev server proxies `/api` to port 8080, so backend endpoints should start with `/api`.
- The frontend uses Node 26 (LTS). When upgrading Node, run the tests before changing anything else: `vitest` and `jsdom` have to support the new version (Vitest 3 with jsdom 26 fails on Node 26 because `fetch` rejects jsdom's `AbortSignal`).
- shadcn/ui is set up by hand (`components.json`, theme tokens in `src/index.css`). Add components to `components/ui/` manually and restyle them to the mockups. Build screens from these components instead of native controls. Use `components/OptionSelect` for dropdowns, which wraps `ui/select` and allows an empty choice, and `components/DatePicker` for dates, which the mockups still show as native inputs.
- Routes are defined in `src/App.tsx` with React Router and share `components/layout/AppLayout`. Load data with the `useApiGet` hook in `lib/`, built on `lib/api.ts`, which turns `ProblemDetail` errors into an `ApiError` with a message that can be shown to the user. Forms leave validation to the server and show its `errors` (`ApiError.errors`, keyed by field) under each `Field`; do not repeat those rules in the client. `JobForm` serves both the add and the edit page. Interviews and notes share `components/RecordSection`, small dialog forms use `lib/useSave`, and every delete goes through `components/DeleteDialog`. Parse API dates with `lib/date.ts`, since `new Date("yyyy-MM-dd")` reads them as UTC.
- `UI Designs/` holds the UI mockups. See "UI design" below before building any screen.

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
- Controllers map to plural paths: `/api/jobs`, `/api/companies`, `/api/interviews`, `/api/notes`. The dashboard is a single resource at `/api/dashboard`.
- For errors, throw `ResourceNotFoundException` (404) or `ConflictException` (409) from the service. `common/GlobalExceptionHandler` turns them, and validation failures (400), into `ProblemDetail` responses. Every message a client can see is a Korean sentence that explains the reason: give each DTO constraint its own `message`, and never expose class names or exception messages from libraries.
- Return paged lists as `common/PageResponse`, not Spring's `Page`.
- Write tests with JUnit Jupiter and AssertJ. Test services with Mockito unit tests (no Spring context) and controllers with `@WebMvcTest`. Test non-trivial repository queries with `@DataJpaTest` against PostgreSQL (`@AutoConfigureTestDatabase(replace = NONE)`); tables may already hold real data, so never assume they are empty.
- Do not bend production code just to make a test pass. If a test fails, find out whether the code or the test is wrong, and fix that.

### UI design

The mockups in `UI Designs/` are the source of truth for how the frontend looks and for its Korean text. `project-scope.md` still decides behavior and what is in v1. Before building a screen, read its `.dc.html` file and match its layout, spacing, colors, and wording.

Use only the v1 files:

| Screen | Files |
| --- | --- |
| Dashboard | `DashboardMockup`, `EmptyDashboard` |
| All jobs | `AllJobs`, `EmptyJobs` |
| Job detail | `JobDetail` |
| Job form | `AddJob` (no edit mockup exists; editing reuses this form) |
| Dialogs over the job form | `AddCompany`, `AddCompanyDuplicate` |
| Dialogs over job detail | `AddInterview`, `EditInterview`, `DeleteInterview`, `AddNote`, `EditNote`, `DeleteNote`, `DeleteJob` |

Ignore `Main`, `Web*`, and `Mobile*`. They are an older design (TrackMyJob) with a board, calendar, and alerts that are not in v1.

Turning mockups into code:

- The files are static references with inline styles and sample data. Rebuild them with React, Tailwind, and shadcn/ui; do not copy their markup, import `_runtime/`, or edit them.
- Use the theme tokens in `frontend/src/index.css` instead of repeating hex codes. The blue accent is `brand`; `accent` is shadcn/ui's gray hover background. The shared values are:
  - Font: Geist, then Noto Sans KR; 14px base; `word-break: keep-all`
  - Text `#0a0a0a`, secondary text `#5f5f5f`, dividers `#ebebeb`, input borders `#d0d0d0`, button borders `#d9d9d9`
  - Accent `#155dfc`, destructive and error `#c10007`, warning `#8a3b00`
  - Primary buttons are black pills, not blue. Inputs are 44px high with a 10px radius. Dialogs are at most 460px wide with an 18px radius.
- Keep the accessibility markup shown in the mockups (`aria-current`, `aria-pressed`, `aria-sort`, `role="alertdialog"` for deletes, labels on icon buttons).

Labels for API enum values:

| `ApplicationStatus` | Label | Dot |
| --- | --- | --- |
| `SAVED` | 저장 | `#a8cbff` |
| `APPLIED` | 지원 완료 | `#6b9dff` |
| `INTERVIEWING` | 면접 진행 | `#155dfc` |
| `OFFER` | 오퍼 | `#0a0a0a` |
| `REJECTED` | 불합격 | `#c4c4c4` |
| `WITHDRAWN` | 지원 취소 | hollow, `#c4c4c4` border (not in the mockups) |

`WorkType`: `REMOTE` 원격, `HYBRID` 하이브리드, `ON_SITE` 사무실 출근. An expired job shows a gray 만료 badge; a deadline today shows 오늘 in the accent color, and later ones show D-n.

The all jobs mockup sorts by deadline ascending, but the API defaults to `createdAt,desc`, so send `sort=deadline,asc`. API page numbers start at 0, while the page number in the browser URL starts at 1.

Status filter tab counts come from `GET /api/jobs/status-counts`. Pass it the same `search` as the list, so the tabs match the results. Show the empty dashboard only when `totalJobs` is 0; the other counts can all be 0 while jobs exist.

If a mockup needs data the API does not return, extend the API; do not hardcode values or silently drop the element.

There are no v1 mockups for loading, request errors, a search with no results, a dashboard with jobs but no upcoming deadlines, or mobile. Follow the existing style for these.

## Domain rules that are easy to get wrong

- "Total applied" counts every job with an `applied_date`, whatever its status. The Interviews, Offers, and Rejected cards count by current status only.
- "Deadlines coming soon" includes only `Saved` jobs with a deadline from today through the next 7 days. The dashboard card and list must use the same criteria.
- "Expired" is not a status. It is derived from a `Saved` job whose deadline has passed.
- A duplicate `job_url` triggers a warning but must not block saving, so do not put a unique constraint on it. `company_name` is unique.
- Job search covers company name and notes as well as job title, so it spans three tables. Notes are one-to-many, so make sure a job with several matching notes appears only once and does not skew pagination.
