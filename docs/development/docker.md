# Docker and deployment

The production image is built by `Dockerfile` (multi-stage, `node:26-slim`, Next.js standalone output) and run by `compose.yaml`. Development, tests and CI need neither 1Password nor a running container.

## What the image holds

- Next.js standalone server (`server.js`, `.next/static`), production `node_modules`, `drizzle/` migrations, and `lib/` plus `scripts/migrate.ts` for the migrate step. No `.env` files, credentials, test data or dev dependencies (`.dockerignore` keeps them out of the build context).
- Runs as the non-root `node` user. `/data` is owned by that user and is the volume mount point.
- `HEALTHCHECK` calls `GET /api/health` on the container's `PORT`.
- Configuration comes only from env: `NODE_ENV=production`, `PORT` (default 3000) and `DATABASE_PATH` (default `/data/app.db`). Override them at run time.

## Run locally with compose

```sh
docker compose up --build         # migrate, then the App on http://localhost:3000
docker compose down               # stop; the named volume `data` keeps your Tasks
docker compose down --volumes     # stop and delete the data
```

- `migrate` is a one-off service using the same image (`node scripts/migrate.ts`). `app` starts only after it exits successfully (`service_completed_successfully`), so the App never runs on an unmigrated database. Migrations are idempotent, so re-running them against an existing volume is safe.
- `app` has `init: true` so SIGTERM reaches Node. Next.js exits 143 on SIGTERM after closing its server; `docker compose stop` takes well under a second.
- Set `PORT` to use another host and container port, e.g. `PORT=3100 docker compose up`.
- Run the e2e suite against the container, changing only the base URL: `E2E_BASE_URL=http://localhost:3000 pnpm test:e2e`. The suite does not reset data, and the desktop empty-state test assumes a fresh volume: run `docker compose down --volumes` first.

## Pin an image in an external deployment

An external compose file references the published image by exact tag or digest, never `latest` (see the release workflow): `image: ghcr.io/<owner>/<repo>:1.2.3` or `image: ghcr.io/<owner>/<repo>@sha256:<digest>`. Keep the `migrate` plus `app` shape from `compose.yaml`, with `image:` instead of `build:`.

## Back up and restore SQLite

Never copy a live WAL database file: the data may sit in `-wal`. Use SQLite's online backup, which is consistent while the App runs. The image has no `sqlite3` CLI, but it has better-sqlite3:

```sh
docker compose exec app node -e "
const Database = require('better-sqlite3');
new Database(process.env.DATABASE_PATH, { readonly: true })
  .backup('/data/backup.db').then(() => console.log('backup ok'));
"
docker compose cp app:/data/backup.db ./backup.db
```

`VACUUM INTO '/data/backup.db'` (through `sqlite3` or better-sqlite3's `exec`) works as well.

Restore with the App stopped, and remove the old `-wal` and `-shm` files so they are not replayed over the restored file:

```sh
docker compose stop app
docker compose cp ./backup.db app:/data/restore.db   # works on a stopped container
docker compose run --rm --no-deps --user root --entrypoint sh app -c \
  'mv /data/restore.db /data/app.db && chown node:node /data/app.db && rm -f /data/app.db-wal /data/app.db-shm'
docker compose up -d
```

## Secrets with 1Password

The App has no secrets today beyond configuration, but production secrets must never touch disk or git. `secrets.op.env` is a committed template of `op://` references. Resolve it at deploy time with the 1Password CLI, which injects values into the process environment only:

```sh
op run --env-file=secrets.op.env -- docker compose up -d
```

Compose substitutes `${VAR}` from that environment (see `compose.yaml`). Add a line to `secrets.op.env` and a matching `environment:` entry in `compose.yaml` for each new secret. Nothing in development, tests or CI calls `op`.
