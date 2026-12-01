# Backend - Meela intake API

Rust (Poem) REST API using SQLite for the intake form. Priorities: GDPR-conscious data handling and clean, correct error handling.

## Run

First create your `.env` from the tracked example. `.env.example` is committed so you know which
variables to set; your real `.env` is git-ignored and must never be committed:

```sh
# macOS / Linux
cp .env.example .env

# Windows (PowerShell)
Copy-Item .env.example .env

# Windows (cmd)
copy .env.example .env
```

`DATABASE_URL` is required - the server will not start without it (the example sets it to
`sqlite://data.db`). No `sqlx-cli` is needed: the server creates the SQLite file and runs its
migrations on startup.

```sh
cargo run      # http://localhost:3005
```

From the repo root, `make dev-backend` runs the same thing. (`make` is optional and not preinstalled
on Windows - the `cargo` command above works everywhere.)

`DATABASE_URL` is read from the environment or that `.env` file. This is a pure JSON API; the
frontend (`../frontend`) is a separate app that calls it.

## API

| Method | Path | Purpose |
| --- | --- | --- |
| `POST` | `/api/submissions` | Create a submission; returns `{ id, current_step, status }`. |
| `GET` | `/api/submissions/:id` | Read full state (resume). |
| `PATCH` | `/api/submissions/:id` | Partial update: `current_step`, `is_emergency`, `country`, `consent_given`, `answers`. |
| `POST` | `/api/submissions/:id/complete` | Mark completed (locks further edits). |
| `DELETE` | `/api/submissions/:id` | Erase the submission and its answers (GDPR). |

`PATCH` answers use replace-per-key semantics: each provided question key fully replaces that key's
stored values; keys not provided are left untouched.

### Errors

Every failure returns `{ "error": { "code", "message" } }` with the matching status: `400` (malformed id or body), `404` (unknown id), `409` (editing a completed submission), `500` (internal - logged server-side, never leaking details or personal data).

## Layout

```
src/
  main.rs      wiring: routes, CORS, pool
  routes.rs    handlers for the five endpoints
  models.rs    row + request/response types
  database.rs  pool setup, create-if-missing, embedded migrations
  error.rs     ApiError -> HTTP status + JSON body
migrations/    SQL schema (submissions, answers with ON DELETE CASCADE)
```

## Data model

- `submissions` - metadata only: `id` (UUID), `status`, `current_step`, `is_emergency`, `country`,
  `consent_given`, timestamps. No IP or other network identifier is stored.
- `answers` - normalised, one row per `(submission, question_key, value)`; multi-select answers are several rows. `ON DELETE CASCADE` makes erasure a single delete on `submissions`.
