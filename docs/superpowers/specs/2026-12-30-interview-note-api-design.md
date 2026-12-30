# Interview and note CRUD API design

Status: approved 2026-12-30

## Intent
Record interview dates and notes for each job, for the job detail page.

## API
The same five endpoints exist under `/api/interviews` and `/api/notes`.

| Request | Success | Failure |
|---|---|---|
| `GET ?jobId=` | 200, all entries of that job | 400, 404 (unknown job) |
| `GET /{id}` | 200 | 400, 404 |
| `POST` | 201 with `Location` | 400, 404 (unknown job) |
| `PUT /{id}` | 200 | 400, 404 |
| `DELETE /{id}` | 204 | 400, 404 |

- Interview: `jobId`, `date` (required), `type` (optional, at most 100 characters). Earliest date first.
- Note: `jobId`, `note` (required, not blank, line breaks kept). Newest first. The server sets `createdAt`.
- `jobId` is only accepted on create. An entry cannot move to another job.
- Adding an interview does not change the job's status.

## Approaches
- **Job status:** leave it to the user (chosen, recording a past interview never corrupts the status) or switch to `INTERVIEWING` automatically (needs rules for undoing it).
- **Paths:** `/api/interviews?jobId=` (chosen, matches `CLAUDE.md`) or `/api/jobs/{id}/interviews` (longer, and the job id is not needed to update or delete).

## Non-goals
Interview time of day (the table stores only a date), pagination, and any schema change.

## Tests
Mockito, `@WebMvcTest`, and a manual check against PostgreSQL over HTTP.
