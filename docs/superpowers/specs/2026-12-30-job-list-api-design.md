# Job list API design

Status: approved 2026-12-30

## Intent
Find saved and applied jobs quickly on the All jobs page, and see which deadlines are close.

## API
`GET /api/jobs?search=&status=&sort=&page=&size=`

| Parameter | Behavior |
|---|---|
| `search` | Case-insensitive partial match on job title, company name, or any note. `%` and `_` are literal. Blank means no search. |
| `status` | One status. Blank means all. |
| `sort` | `createdAt,desc` (default), `deadline,asc`, or `deadline,desc`. Jobs without a deadline always come last. |
| `page`, `size` | Zero-based page, default size 10, at most 100. |

- Response: `content`, `page`, `size`, `totalElements`, `totalPages`.
- Each item: `id`, `jobTitle`, `companyId`, `companyName`, `appliedStatus`, `appliedDate`, `deadline`, `expired`, `location`, `workType`. Long texts are only in the detail response.
- Ties are ordered by id, so pages never overlap.
- Invalid values return 400. A page past the end is empty.

## Approaches
- **Note search:** `EXISTS` subquery (chosen, one row per job and a correct total) or `JOIN` with `DISTINCT` (multiplies rows, complicates sorting and counting).
- **Default order:** newest first (chosen) or nearest deadline first (old expired jobs would fill the first page).

## Non-goals
Filtering by several statuses or by expiry, full-text search, and any schema change.

## Tests
Mockito, `@WebMvcTest`, and `@DataJpaTest` against PostgreSQL for the query. Database tests roll back and do not assume empty tables.
