# typescript-app-template

A private GitHub template repository for self-hosted TypeScript web apps. It holds one Next.js App Router application at the root, wired end to end with a database, lint, format, tests and agent instructions, so every App starts from the same verified foundation. See `GLOSSARY.md` for the vocabulary and `docs/adr/` for the decisions.

## Stack

- Node 26, pnpm 12, Next.js 16 (App Router), React 19, TypeScript 7 (strict)
- Tailwind CSS 4 and shadcn/ui
- SQLite through Drizzle ORM and better-sqlite3, Zod 4 for validation
- Vitest and Playwright for tests
- Oxlint (type-aware) and Oxfmt for lint and format, Fallow and ast-grep for analysis

All dependencies are pinned to exact versions.

## Prerequisites

- Node 26.13.1 (see `.nvmrc`)
- pnpm 12.23.0 (the `packageManager` field; enable it with Corepack or install it directly)

## Quick start

```sh
pnpm install --frozen-lockfile
pnpm dev        # http://localhost:3000, needs no .env file
pnpm check      # format check, lint, typecheck, unit tests
```

Run `pnpm check:full` before opening a pull request. Scripts whose implementation lands in a later ticket fail with a message naming that ticket.

## Example feature

The Example feature is a to-do list of Tasks (`features/tasks/`, page at `/`). You can add a Task (title required, up to 120 characters; optional notes), edit it, mark it done or open again, and delete it; the list survives reloads. Apply the schema first with `pnpm db:migrate`. The Task table is in `lib/schema.ts`; its migration is in `drizzle/`.

Every App removes the Example feature before building its own: follow `docs/development/removing-the-example-feature.md`.

## Configuration

Environment variables are parsed once by `lib/env.ts` with Zod; `.env.example` documents each one. `pnpm dev` needs none. Scripts load an optional `.env.local`. In production (`NODE_ENV=production`) `DATABASE_PATH` is required, and the App refuses to start with a message naming any missing or invalid variable.

## Tests and health

- `pnpm test:unit`: pure functions (Vitest). `pnpm test:integration`: real temporary SQLite files (Vitest, `*.integration.test.ts`). `pnpm test:e2e`: Playwright against its own server on `E2E_PORT` (default 3100), its own database (`data/e2e.db`) and build folder (`.next-e2e`), so it runs beside `pnpm dev`. The e2e server resets and migrates `data/e2e.db` at the start of every run. The suite runs at a desktop and a mobile viewport; the empty-state check runs only in the desktop project, which starts on the fresh database. `pnpm test` runs all three.
- Set `E2E_BASE_URL` to run the e2e suite against an already running App instead.
- `GET /api/health` runs `SELECT 1` and returns `200 {"status":"ok"}`, or `503` with the error. `pnpm health` calls it on the configured `PORT` and exits non-zero when unhealthy.

## Database

`pnpm db:generate` writes migrations from `lib/schema.ts` into `drizzle/`, `pnpm db:migrate` applies them, `pnpm db:studio` opens Drizzle Studio on `DATABASE_PATH`. The connection (`lib/db.ts`) sets WAL, `foreign_keys = ON` and a 5 second `busy_timeout`.

## Docker

`docker compose up --build` builds the production image (`Dockerfile`: `node:26-slim`, standalone output, non-root, `HEALTHCHECK` on `/api/health`), runs the one-off `migrate` service, then starts the App on http://localhost:3000 with data on the named volume `data`. Compose, backup and restore, pinning an image, and 1Password secrets (`secrets.op.env`) are in `docs/development/docker.md`.

## CI

`.github/workflows/ci.yml` runs on pull requests and pushes to `main`: frozen-lockfile install, format check, lint, typecheck, unit, integration and e2e tests, the build and Fallow (`pnpm fallow`; see `docs/development/analysis.md`, which also covers ast-grep), plus a separate job that builds the Docker image.

## Release

Pushing a semver tag (`git tag v1.2.3 && git push origin v1.2.3`) runs `.github/workflows/release.yml`, which publishes a private image to `ghcr.io/<owner>/<repo>` (lowercased from `github.repository`) tagged `1.2.3`, `1.2`, `1` and `sha-<short>`, never `latest`, and prints the digest in the run summary. See `docs/development/docker.md` to pin it.

Agents and contributors: read `AGENTS.md`.
