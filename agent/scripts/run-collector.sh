#!/bin/bash
# Runs the price collector from a dedicated checkout (outside iCloud). Called by the LaunchAgent.
set -uo pipefail
export PATH="/opt/homebrew/bin:/usr/local/bin:/usr/bin:/bin"

REPO="$(cd "$(dirname "$0")/../.." && pwd)"
cd "$REPO" || exit 1
echo "=== $(date -u +%FT%TZ) collector start ($REPO)"

# Pick up products.csv and code changes from main. A failed pull never stops the run.
git pull --ff-only --quiet || echo "git pull failed; running the current checkout"

cd agent || exit 1
if [ ! -f .env ]; then
  echo "agent/.env missing; copy it from your main checkout"
  exit 1
fi
if [ ! -d node_modules ] || [ package-lock.json -nt node_modules/.package-lock.json ]; then
  npm ci --silent || exit 1
fi

npx tsx --env-file=.env src/collect.ts
status=$?
echo "=== $(date -u +%FT%TZ) collector exit $status"
exit $status
