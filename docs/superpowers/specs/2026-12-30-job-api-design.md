# Job CRUD API design

Status: approved 2026-12-30

## Intent
Record the full posting, deadline, and status of jobs I applied to or plan to apply to, so nothing is lost when a listing disappears.

## API

| Request | Success | Failure |
|---|---|---|
| `GET /api/jobs/{id}` | 200 | 400, 404 |
| `GET /api/jobs/duplicates?url=` | 200, jobs with the same URL (may be empty) | 400 |
| `POST /api/jobs` | 201 with `Location` | 400, 404 (unknown company) |
| `PUT /api/jobs/{id}` | 200 | 400, 404 |
| `DELETE /api/jobs/{id}` | 204, also deletes its interviews and notes | 400, 404 |

- Required: `companyId`, `jobTitle`. Short text fields hold at most 255 characters. `jobUrl` must start with `http://` or `https://`; blank means none.
- `appliedStatus` defaults to `SAVED` on create and is required on update, because `PUT` replaces the whole job.
- `appliedDate` is never filled in automatically.
- `expired` is derived: `SAVED` with a deadline before today. It is not stored.
- The response includes the company (`id`, `companyName`, `about`), but not interviews or notes.

## Approaches
- **Duplicate URL warning:** a lookup before saving (chosen, warns before the posting is pasted) or a flag in the save response (simpler, but the job is already saved). Saving a duplicate is always allowed.
- **New company:** create it first through `POST /api/companies` (chosen, simple input rules) or accept it inside the job request (one step, but more complex rules). If saving the job fails, the new company remains and can be picked later.

## Non-goals
Job list, search, filter, sort, and pagination (next PR), interviews, notes, and any schema change.

## Tests
Mockito unit tests for the service, `@WebMvcTest` for the controller, and a manual check against PostgreSQL over HTTP.
