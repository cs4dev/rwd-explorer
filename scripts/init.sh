#!/usr/bin/env bash
# One idempotent setup: .env, packages, Supabase in Docker, migrations, sample data,
# query login, demo account. Run it again any time; it only does what is missing.
#   --reload   load the sample again even if it is already there
set -euo pipefail
cd "$(dirname "$0")/.."

need() { command -v "$1" >/dev/null || { echo "Missing: $1. $2" >&2; exit 1; }; }
need docker "Install Docker and start it."
need node "Install Node 22 or later."
need unzip "Install unzip."
docker info >/dev/null 2>&1 || { echo "Docker is not running. Start it and try again." >&2; exit 1; }

DB=supabase_db_rwd-explorer
sql() { docker exec -i "$DB" psql --quiet --username postgres --dbname postgres --set ON_ERROR_STOP=1 --tuples-only --no-align "$@"; }
get() { sed -n "s/^$1=//p" .env | head -1; }
put() { # put NAME value: replace the line in .env, or add it
  if grep -q "^$1=" .env; then
    awk -v n="$1" -v v="$2" 'index($0, n "=") == 1 { print n "=" v; next } { print }' .env > .env.tmp && mv .env.tmp .env
  else printf '%s=%s\n' "$1" "$2" >> .env; fi
}
random() { node -e 'process.stdout.write(require("node:crypto").randomBytes(24).toString("hex"))'; }

echo "1/6 Environment"
[ -f .env ] || cp .env.example .env
chmod 600 .env
# Settings added to .env.example since this .env was made.
while IFS='=' read -r name value; do
  case "$name" in ''|\#*) ;; *) grep -q "^$name=" .env || put "$name" "$value" ;; esac
done < .env.example
[ -n "$(get QUERY_DB_PASSWORD)" ] || put QUERY_DB_PASSWORD "$(random)"
[ -n "$(get KERNEL_TOKEN)" ] || put KERNEL_TOKEN "$(random)"

echo "2/6 Packages"
[ -d node_modules ] && [ node_modules -nt package-lock.json ] || npm ci

echo "3/6 Supabase"
# A stack from before Envoy still has Kong on the gateway's port. Stopping keeps the data.
[ -z "$(docker ps --quiet --filter name=supabase_kong_rwd-explorer)" ] || npx supabase stop
# Our gateway goes first, because the CLI checks PostgREST through it. The network is the CLI's.
# Compose wants every setting, though the gateway uses none, and the first run has no key yet.
docker network inspect supabase_network_rwd-explorer >/dev/null 2>&1 || docker network create supabase_network_rwd-explorer >/dev/null
SUPABASE_URL=unused SUPABASE_PUBLISHABLE_KEY=unused docker compose up --detach --wait envoy
npx supabase start --exclude kong >/dev/null
status=$(npx supabase status -o env 2>/dev/null)
value() { printf '%s\n' "$status" | sed -n "s/^$1=\"\{0,1\}\([^\"]*\)\"\{0,1\}$/\1/p" | head -1; }
put SUPABASE_URL http://127.0.0.1:54321 # the CLI does not report an address without its own gateway
put SUPABASE_PUBLISHABLE_KEY "$(value PUBLISHABLE_KEY)"
npx supabase migration up >/dev/null 2>&1 || { npx supabase migration up; exit 1; }

echo "4/6 Sample data"
if [ "${1:-}" = "--reload" ] || [ "$(sql --command 'select count(*) from public.cohort')" = 0 ]; then
  bash scripts/load-omop.sh
else echo "Already loaded"; fi

echo "5/6 Query login"
# Sent on stdin, so the password is not in any process list.
printf "alter role query_reader password '%s';\n" "$(get QUERY_DB_PASSWORD)" | sql

echo "6/6 Demo account"
SUPABASE_URL="$(get SUPABASE_URL)" SUPABASE_SERVICE_ROLE_KEY="$(value SERVICE_ROLE_KEY)" node scripts/create-demo-user.mjs

echo "Ready. Start the app with: docker compose up -d --build"
