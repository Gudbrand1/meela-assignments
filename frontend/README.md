# Frontend - Meela intake form

React + TypeScript single-page app for the multi-step intake form, built with **Vite** and
**Tailwind CSS**.

## Why this stack

Tailwind is what I assume to be the real stack used by Meela (assumed from your CSS)
`--color-burgundy: #6b1f2c`, `--color-pink`, `--color-light-pink`,
`--color-neon` - in a Tailwind v4 `@theme` block (`src/index.css`)
with Inter + Space Grotesk fonts.

## Run

Needs the backend running on `http://localhost:3005` (see `../backend`).

```sh
npm install
npm run dev      # http://localhost:5173, proxies /api -> :3005
```

From the repo root, `make install` then `make dev-frontend` do the same.
(`make` is optional and not preinstalled on Windows)

Other scripts:

```sh
npm run build        # type-check + build a static bundle into dist/
npm run preview      # serve the built bundle locally
npm run format       # Prettier
npm run format:check # Prettier check only
```

## Structure

```
src/
  api/client.ts                   typed fetch wrapper (one function per endpoint)
  types.ts                        request/response types mirroring the Rust DTOs
  hooks/useAutosave.ts            debounced autosave + flush on nav / tab-hide / unmount
  data/questions.ts               data-driven step sequence (emergency, consent, question, review)
  data/emergencyResources.ts      per-country emergency numbers
  components/                     reusable, presentational building blocks
  pages/StartPage.tsx '/'         creates a submission, redirects to its resume URL
  pages/FormPage.tsx  '/form/:id' loads state, resumes, drives the steps and saving
```

The step flow is **data-driven**: add or reorder entries in `data/questions.ts` and the progress
dots and controller follow automatically.
