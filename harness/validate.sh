#!/usr/bin/env bash
# Master validation gate: the objective judge of "done" (RULES R1).
# Categories: A build/static, B tests, B2 the real stack in Docker, C rules-as-greps, D workflow sync.
#
#   (no args)  full gate: A + B + B2 + C + D. Run by QA (and by the dev on solo tasks).
#   --no-boot  A + B + C + D. Run by the developer.
#   --static   A + C + D. Run by the code reviewer.
#
# Checks that do not depend on each other run side by side. Each writes to its own log,
# and a failing check prints the end of it. Nothing is skipped when something is missing: it fails.
set -uo pipefail
cd "$(dirname "$0")/.."

RUN_TESTS=1; RUN_BOOT=1
case "${1:-}" in
  --static)  RUN_TESTS=0; RUN_BOOT=0 ;;
  --no-boot) RUN_BOOT=0 ;;
  '') ;;
  *) echo "Unknown option: $1" >&2; exit 2 ;;
esac

logs=$(mktemp -d)
started=0
cleanup() { [ "$started" -eq 0 ] || docker compose stop --timeout 3 >/dev/null 2>&1; rm -rf "$logs"; }
trap cleanup EXIT

fail=0; n=0
ok()  { printf '  ✓ %s\n' "$1"; n=$((n+1)); }
bad() { printf '  ✗ %s\n' "$1"; fail=1; n=$((n+1)); }
wired() { [ "$n" -gt 0 ] || { printf '  ✗ %s: no checks wired\n' "$1"; fail=1; }; n=0; }

# start NAME command...   runs it in the background
# finish NAME             waits for it and reports
start() { local name=$1; shift; "$@" >"$logs/$name" 2>&1 & eval "pid_${name//-/_}=$!"; }
finish() {
  local pid="pid_${1//-/_}"
  if wait "${!pid}"; then ok "$1 ${2:-}"; else bad "$1"; tail -40 "$logs/$1" | sed 's/^/      /'; return 1; fi
}

printf '=== 0. Harness integrity ===\n'
left=$(grep -rlE '\{\{[A-Z0-9_]+\}\}' SPEC.md RULES.md CLAUDE.md harness docs .github/workflows 2>/dev/null)
[ -z "$left" ] && ok "no unfilled placeholders" || bad "unfilled placeholders in: $(echo $left)"
n=0

printf '\n=== A. Build / static ===\n'
start typecheck npm run typecheck
start lint npm run lint
start build npm run build
finish typecheck; finish lint; finish build "(three separate apps)"
[ "$fail" -eq 0 ] || { [ "$RUN_TESTS" -eq 0 ] || echo "  B and B2 not run: fix A first"; RUN_TESTS=0; RUN_BOOT=0; }
wired A

if [ "$RUN_TESTS" -eq 1 ]; then
  printf '\n=== B. Tests ===\n'
  running=$(docker compose ps --quiet --status running 2>/dev/null | wc -l | tr -d ' ')
  [ "$running" -gt 0 ] || started=1
  # The tests use the real kernel and the real database.
  if docker compose up --detach --build --wait kernel envoy >"$logs/kernel" 2>&1; then
    # Building the other images does not touch what the tests use, so both go at once.
    [ "$RUN_BOOT" -eq 0 ] || start images docker compose build
    start tests npm test
    if finish tests; then
      summary=$(sed 's/\x1b\[[0-9;]*m//g' "$logs/tests" | grep -E '^[[:space:]]+Tests ')
      echo "$summary" | grep -qE 'skipped|todo' && bad "tests were skipped:$summary" || ok "none skipped:$summary"
    fi
  else bad "kernel or gateway did not start (run npm run setup)"; tail -20 "$logs/kernel"; fi
  wired B
fi

if [ "$RUN_BOOT" -eq 1 ]; then
  printf '\n=== B2. The real stack in Docker ===\n'
  [ -z "${pid_images:-}" ] || finish images
  if docker compose up --detach --wait >"$logs/up" 2>&1; then
    ok "every container is healthy"
    start browser-tests env EXPECT_DOCKER=1 npm run test:e2e
    if finish browser-tests; then
      grep -qE '[0-9]+ (skipped|flaky|did not run)' "$logs/browser-tests" && bad "browser tests skipped or flaky" || ok "none skipped: $(grep -E '^ +[0-9]+ passed' "$logs/browser-tests" | xargs)"
    fi
  else bad "containers did not become healthy"; tail -20 "$logs/up"; fi
  wired B2
fi

printf '\n=== C. Rules as greps ===\n'
client="apps/shell/src apps/cohorts/src apps/query/src packages/shared/src"
found() { grep -rnE "$@" 2>/dev/null; }

# R3: the access migration covers every table that existed then. A later one must protect its own.
unprotected=$(for f in supabase/migrations/*.sql; do
  [[ "$f" > "$(ls supabase/migrations/*_access.sql)" ]] || continue
  grep -qiE 'create table' "$f" && ! grep -qi 'enable row level security' "$f" && echo "$f"
done)
[ -z "$unprotected" ] && ok "R3 row-level security on every table" || bad "R3 no row-level security in: $unprotected"
# R4
found ':8888|KERNEL_TOKEN|KERNEL_URL|sk-ant|anthropic\.com|@anthropic-ai|QUERY_DB_PASSWORD' $client && bad "R4 kernel or Claude reached from the browser" || ok "R4 browser code knows nothing of the kernel or Claude"
leaked=0
for name in QUERY_DB_PASSWORD KERNEL_TOKEN ANTHROPIC_API_KEY; do
  value=$(sed -n "s/^$name=//p" .env 2>/dev/null)
  [ -z "$value" ] || ! grep -rqF -- "$value" apps/*/dist || { leaked=1; echo "      $name"; }
done
[ -f .env ] && ls apps/*/dist/index.html >/dev/null 2>&1 && [ "$leaked" -eq 0 ] && ok "R4 no secret in the built files" || bad "R4 a secret is in the built files, or there is nothing to check"
# R5
[ "$(grep -rlE 'insert into (public\.)?cohort\b' supabase scripts services apps packages --include='*.sql' --include='*.ts' --include='*.tsx' --include='*.py' --include='*.sh' --include='*.mjs' --exclude-dir=node_modules --exclude-dir=dist | wc -l | tr -d ' ')" = 1 ] \
  && ok "R5 one writer of cohort" || bad "R5 cohort is written in more than one place"
# R6
found 'rwd_query\.run\("\$\{payload\}"\)' services/api/src/kernel.ts >/dev/null && ! found 'code:.*\$\{(job\.)?sql' services/api/src && ok "R6 SQL reaches the kernel encoded" || bad "R6 SQL is put into code"
# R8
grep -q "page: 'landing'" apps/shell/src/routes.ts && grep -q "page: 'not-found'" apps/shell/src/routes.ts && ok "R8 landing and not-found" || bad "R8 landing or not-found is missing"
# R9
found 'TODO|FIXME|not implemented|NotImplemented|lorem ipsum' $client services/api/src services/kernel/*.py scripts && bad "R9 unfinished code" || ok "R9 nothing unfinished"
# R10
git check-ignore -q .env && [ -z "$(git ls-files .env)" ] && ok "R10 .env is kept out of git" || bad "R10 .env could be committed"
# R11 (eslint covers console)
found '^[[:space:]]*print\(' services/kernel/*.py && bad "R11 print in the kernel module" || ok "R11 no print"
# SPEC §8: every criterion has a test that names it. AC-14 is this gate's own boot plus the README.
missing=$(for i in $(seq 1 17); do [ "$i" = 14 ] || grep -rqE "AC-$i([^0-9]|$)" tests apps/*/test packages/*/test services/api/test || echo "AC-$i"; done)
[ -z "$missing" ] && ok "every acceptance criterion has a test" || bad "no test names: $missing"
bash harness/check-mockup.sh >"$logs/mockup" 2>&1 && ok "mockup and SPEC agree" || { bad "mockup"; tail -10 "$logs/mockup"; }
wired C

printf '\n=== D. Workflow sync ===\n'
bash harness/validate-workflow.sh >/dev/null 2>&1 && ok "workflow contracts in sync" || bad "workflow sync (run harness/validate-workflow.sh)"

mode=""
[ "${1:-}" = "" ] || mode=" (${1#--})"
if [ "$fail" -eq 0 ]; then printf '\nVALIDATION%s: PASS\n' "$mode"; exit 0
else printf '\nVALIDATION%s: FAIL\n' "$mode"; exit 1; fi
