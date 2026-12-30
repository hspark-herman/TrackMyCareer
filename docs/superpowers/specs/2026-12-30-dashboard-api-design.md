# Dashboard API design

Status: approved 2026-12-30

## Intent
Show the state of the job search at a glance and make sure no deadline is missed.

## API
`GET /api/dashboard` returns the five cards and the deadline list together.

| Field | Counts |
|---|---|
| `totalApplied` | Every job with an `applied_date`, whatever its status |
| `interviews`, `offers`, `rejected` | Jobs whose current status is `INTERVIEWING`, `OFFER`, or `REJECTED` |
| `deadlinesComingSoon` | `SAVED` jobs with a deadline from today through 7 days from today |
| `upcomingDeadlines` | The jobs counted in `deadlinesComingSoon`, nearest deadline first |

- `deadlinesComingSoon` is the size of `upcomingDeadlines`, so the card and the list cannot disagree.
- List items use the same format as the job list (`JobSummaryResponse`).

## Approaches
- **One endpoint** (chosen, the page always needs both) or separate endpoints for cards and list (more requests, and the numbers could disagree).
- **Several simple count queries** (chosen, easy to read) or one combined aggregate query (fewer round trips, no visible gain for one user's data).

## Non-goals
Analytics over time, a configurable deadline window, and any schema change.

## Tests
Mockito, `@WebMvcTest`, `@DataJpaTest` for the date boundaries, and a manual check over HTTP.
