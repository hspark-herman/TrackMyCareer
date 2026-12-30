# Readable error messages design

Status: approved 2026-12-30

## Intent
Every error response says in plain Korean what was wrong and how to fix it, so the UI can show it as is.

## Behavior
- All errors keep the `ProblemDetail` format and their status codes. `title` and `detail` are always Korean, whatever the `Accept-Language`.
- `detail` alone explains the reason. For invalid fields, `errors` also maps each field to its message.
- Unreadable values name the field and what is accepted: the allowed values of an enum, the date format, or a number.
- Broken JSON, a missing body, a missing parameter, 404, 405, 409, 415, and unknown paths each have their own message.
- An unexpected error returns 500 with a general message. The cause is only written to the server log.

## Approaches
- **Where:** the shared `GlobalExceptionHandler` plus messages on the DTO constraints (chosen) or handling in each controller (duplicated code).
- **Language:** Korean only (chosen, one user) or English (needs translation in the UI).

## Non-goals
Several languages, error codes, and changes to status codes.

## Tests
`@WebMvcTest` for every case above.
