#!/usr/bin/env bash
# Check the production image the way it is deployed: scripts/check-container.sh
#
# 1. Builds and starts the compose stack on a fresh volume (migrate, then the App) and waits
#    for it to be healthy.
# 2. Runs the e2e suite against it through E2E_BASE_URL.
# 3. Adds a marker Task, recreates the containers keeping the volume, and asserts the marker
#    is still listed: data survives a recreate and migrations run again safely on it.
#
# Uses its own compose project (own containers, volume and image tag) on a free port, and
# removes all of it on exit, so it never touches a stack you run yourself.
set -euo pipefail

cd "$(dirname "$0")/.."

export COMPOSE_PROJECT_NAME=app-container-check
export IMAGE_TAG=container-check
PORT="$(node -e 'const s=require("node:net").createServer().listen(0,()=>{console.log(s.address().port);s.close()})')"
export PORT
url="http://localhost:$PORT"
marker="container-check marker $$"

cleanup() {
  status=$?
  if [[ $status -ne 0 ]]; then docker compose logs --tail 50 >&2 || true; fi
  images="$(docker compose config --images 2>/dev/null | sort -u || true)"
  docker compose down --volumes --remove-orphans >&2 || true
  # shellcheck disable=SC2086
  [[ -z "$images" ]] || docker image rm $images >/dev/null 2>&1 || true
  exit "$status"
}
trap cleanup EXIT

# A fresh start: no leftover containers or volume from an earlier run.
docker compose down --volumes --remove-orphans >&2

echo "== Start the stack on a fresh volume ($url)"
docker compose up --build --detach --wait >&2
curl --fail --silent --show-error "$url/api/health" >/dev/null

echo "== Run the e2e suite against the container"
# The volume is disposable, so the suite may delete Tasks to check the empty state.
E2E_BASE_URL="$url" E2E_RESET_DATA=1 pnpm test:e2e

echo "== Add a marker Task, then recreate the containers keeping the volume"
docker compose exec -T -e MARKER="$marker" app node -e '
const Database = require("better-sqlite3");
const db = new Database(process.env.DATABASE_PATH);
db.prepare("INSERT INTO tasks (title) VALUES (?)").run(process.env.MARKER);
db.close();
'
docker compose up --detach --wait --force-recreate >&2
curl --fail --silent --show-error "$url/api/health" >/dev/null

echo "== Assert the data survived"
if curl --fail --silent --show-error "$url/" | grep -q -F "$marker"; then
  echo "OK: the marker Task survived the recreate."
else
  echo "FAIL: the marker Task is gone after recreating the container." >&2
  exit 1
fi
