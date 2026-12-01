# Meela take-home - client intake form with save and resume

A multi-step client intake form that supports **partial submission and resume later**. The frontend
is React + TypeScript; the backend is Rust (Poem) over SQLite. Progress is persisted to the database
(never `localStorage`), and the submission's UUID in the URL is the resume handle.


## Running it

Prerequisites: a recent Rust toolchain and Node 20+. No `sqlx-cli` needed - the server creates the
SQLite file and runs migrations itself on startup.

Run the two processes (a JSON API and the frontend dev server):


```sh
# Terminal 1: backend API on http://localhost:3005
cd backend

# macOS / Linux
cp .env.example .env
# Windows (PowerShell)
Copy-Item .env.example .env
# Windows (cmd)
copy .env.example .env

cargo run

# Terminal 2: frontend dev server on http://localhost:5173
cd frontend
npm install
npm run dev
```


Open `http://localhost:5173`. The Vite dev server proxies `/api` to the backend, so there is nothing
else to configure. (`npm run build` produces a standalone static bundle in `frontend/dist` for
hosting anywhere, e.g. `npm run preview`.)

A `Makefile` wraps these: `make dev-backend`, `make dev-frontend`, `make build`, `make format` too.
(`make` is optional and is not preinstalled on Windows - the commands above work everywhere.)

To run them :

```sh

# Terminal 1: backend API on http://localhost:3005
cd backend 
cp .env.example .env
cd ../
make dev-backend

# Terminal 2: frontend dev server on http://localhost:5173
make dev-frontend
```


## Trying the core feature (resume)

1. Open the app and answer a couple of steps.
2. Copy the URL - it looks like `/form/<uuid>`.
3. Close the tab. Reopen the URL later: the form returns to the step you were on, with your answers
   intact. Progress is read back from the database.

## Architecture

```
frontend/ (React + TS + Tailwind v4 + Vite)
  --> talks to /api -->  backend/ (Rust + Poem)  -->  SQLite (submissions, answers)
```

- **Save strategy:** debounced autosave (~800 ms) while typing, plus a guaranteed flush on
  step navigation and on tab-hide/unmount. Step changes are persisted immediately, so a resume always
  lands exactly where the user was, and free-text typed right before closing the tab is not lost.
- **Identity:** a UUID v4 generated per submission, carried in the URL. No accounts, no IP stored.
- **Separate frontend, not backend-served static files.** The template served a bundled UI from the
  backend (a placeholder `www/index.html`, a `favicon.ico`, a `/static` mount, and an SPA fallback).
  I chose a standalone React app instead, with a dev server and an `/api`
  proxy - which left that static-serving unused, so I removed it (including the placeholder
  `www/index.html` and `favicon.ico`, `favicon.ico` that was re-used in `frontend/public/`). The 
  backend is now a pure JSON API. Trade-off: there is no
  single `cargo run` that also serves the UI; you run the two processes, or build the static bundle
  (`frontend/dist`) and host it anywhere.

## The "spin" on the brief

- **Step 1 is an emergency check.** If the user says they're in crisis, we don't collect intake
  answers - we show a screen that makes clear Meela is not an emergency service and lists
  immediate help for the country they pick (112). We record that the user
  confirmed it was/wasn't an emergency.
- **A dots progress indicator** shows how many steps there are and how far along the user is.

## Data protection (GDPR) notes

Mental-health answers are special-category data, so the design minimises and contains them:

- **No network identifiers.** We never store the IP address or user-agent. The submission UUID is the
  only identifier. Emergency resources are chosen via a country selector, not IP geolocation.
- **Explicit consent** is requested before any health question (`consent_given`).
- **Right to erasure** is a first-class endpoint: `DELETE /api/submissions/:id` hard-deletes the row,
  and answers are removed automatically via `ON DELETE CASCADE`. The completed screen exposes this as
  a "Delete my data" button.
- **No PII in logs.** Only the backend's own errors are logged, never answer content.
- **Containment.** Answers live in their own table, separate from submission metadata.

## REST API

| Method | Path | Purpose |
| --- | --- | --- |
| `POST` | `/api/submissions` | Create a submission; returns its `id`. |
| `GET` | `/api/submissions/:id` | Read full state (used to resume). |
| `PATCH` | `/api/submissions/:id` | Partial update of fields and/or answers. |
| `POST` | `/api/submissions/:id/complete` | Mark completed (locks the submission). |
| `DELETE` | `/api/submissions/:id` | Erase the submission and all answers (GDPR). |

Errors return a stable JSON shape with the right status:
`{ "error": { "code": "not_found", "message": "Submission not found" } }`
- `400` malformed id / bad body, `404` unknown id, `409` editing a completed submission, `500`
internal (logged server-side, never leaking details).

This replaces the template's single `Error` enum, which mapped every failure to `500` and used
`#[error(transparent)]` (forwarding the raw driver/IO message to the client). The `ApiError` type
instead models client-facing outcomes with correct statuses, logs internal errors server-side, and
returns a controlled message - so no implementation detail or personal data leaks out. Startup and
config failures (env vars, `.env`, port binding) are not request errors, so they stay in `main`.

## On the styling - trying to mirror Meela's tech stack


- **Tailwind v4** - determined from css classes used on the website
- **Exact brand tokens** - taken verbatim from their CSS variables (`--color-burgundy: #6b1f2c`,
  `--color-pink: #ff98a4`, `--color-light-pink: #fcd8dd`, `--color-neon: #ebff00`) into a Tailwind v4
  `@theme` block.
- **Fonts** - Inter + Space Grotesk (both free fonts) the other one "Fenul Standard" has
  some comercial licensing so I just avoided it.  
  I also pulled some of the SVGs from the website.

## Deliberate shortcuts (POC scope, 4-6h)

  Called out here (and as `TODO` comments in the code where relevant sections):

- **Fonts load from Google's CDN.** `index.html` pulls Inter and Space Grotesk from Google Fonts,
  which exposes each visitor's IP address to Google - a GDPR concern, and the one place the app
  currently sends a network identifier anywhere. It is flagged in `index.html` and documented under
  "Next steps" below. (Everything else in the app deliberately avoids network identifiers.)
- **No authentication** - the submission UUID in the URL is the capability, per the brief.
- **Permissive CORS** - the API allows any origin (`Cors::new()` in `main.rs`) so the dev frontend
  can call it; a real deployment would restrict it to the known frontend origin(s).
- **No form-schema versioning** - the brief said not to worry about schema changes.
- **Light input validation** - the brief said not to worry about edge cases.
- **Encryption at rest is not configured** - it would matter for real health data (see "Next steps").
- **No automated test suite** - the API was verified by hand across all endpoints and error cases.


## Next steps and ameliorations

- **Fix the fonts and remove the IP leak.** Self-host Inter and Space Grotesk so no visitor data 
  reaches Google server this removes the GDPR concern above with no consent banner needed.
  Optionally license Meela's proprietary brand font, "Fenul Standard" 
  (a paid font, on the order of 55 euros for a full non-trial license).
- **Document and rely on the `.env` convention.** `.env` is git-ignored and never committed; the
  tracked `.env.example` records which variables exist, so a developer copies it to their own `.env`
  and fills in real values. This keeps secrets out of version control by convention and guards against
  accidentally committing credentials.
- **Deployment and hosting.** Serve the static frontend bundle (`frontend/dist`) from any static host
  or CDN, run the backend behind a reverse proxy with TLS, and point the frontend at the deployed API
  URL.
- **Move off SQLite.** Swap SQLite for a production database such as PostgreSQL for concurrent writes,
  managed backups, and encryption at rest. `sqlx` already supports it, so the change is mostly the 
  connection setup and running the migrations against the new engine.
- **Error monitoring.** Internal errors currently go to `log::error!` (local stdout via
  `env_logger` - see `error.rs`). A hosted error tracker such as Sentry (the `sentry` crate
  integrates with Poem/Tower) would add aggregated, alertable reports with stack traces and
  release/context tagging. It must be configured to scrub request bodies and never forward answer
  content or other PII, keeping the "no PII in logs" stance intact.

- **Frontend Improvment.** Could get some improvments especially on the `thank_you_page.png` screenshot,
  animations, and transitions.