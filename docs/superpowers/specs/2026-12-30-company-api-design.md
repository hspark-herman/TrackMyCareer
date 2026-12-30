# Company CRUD API design

Status: approved 2026-12-30

## Intent
Let the user pick an existing company or create a new one when adding a job, and keep company details up to date.

## API

| Request | Success | Failure |
|---|---|---|
| `GET /api/companies` | 200, all companies ordered by name | |
| `GET /api/companies/{id}` | 200 | 404 |
| `POST /api/companies` | 201 with `Location` | 400, 409 |
| `PUT /api/companies/{id}` | 200 | 400, 404, 409 |
| `DELETE /api/companies/{id}` | 204 | 404, 409 |

- Request: `companyName` (required, trimmed, at most 255 characters), `about` (optional).
- Response: `id`, `companyName`, `about`.
- A name that differs only by case is a duplicate: 409.
- A company that has jobs cannot be deleted: 409. Its jobs are left untouched.
- Errors use Spring's `ProblemDetail`, handled in `common` so other features can reuse it.

## Constraints
- No schema change. The database constraint on `company_name` is case-sensitive, so the service does the case-insensitive check and the constraint is the fallback.
- Adds `spring-boot-starter-validation`.
- Follows the server layers and conventions in `CLAUDE.md`.

## Approaches
- **Deleting a company with jobs:** block it (chosen, protects application records) or cascade to its jobs (one step, but loses cover letters, interviews, and notes).
- **Errors:** shared `ProblemDetail` handler (chosen), handling in each controller (duplicated code), or a custom error format (no benefit here).

## Non-goals
Pagination, company search, and the job API.

## Tests
Mockito unit tests for the service and `@WebMvcTest` for the controller.
