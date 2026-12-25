# context — RWD Explorer

> Read this first instead of the full SPEC and RULES. Open those where the task touches them.

## Commands
setup `npm run setup` · typecheck `npm run typecheck` · lint `npm run lint` · test `npm test` · browser tests `npm run test:e2e` · build `npm run build` · run `docker compose up -d --build` or `npm run dev` · gate `bash harness/validate.sh` (`--no-boot` dev, `--static` review, full = QA/solo)
Run each command exactly as written, from the repo root, one per call: no `./`, no `cd … &&`, no pipes or `&&` chains. `.claude/settings.json` pre-approves these forms; anything else asks for permission.

## Frozen rules (full text in RULES.md)
- R1 done = the gate exits 0. R2 SPEC is law.
- R3 Postgres grants and row-level security stop writes, nothing else is trusted to.
- R4 only `services/api` talks to the kernel and Claude.
- R5 a cohort is defined once, in its table row. No app code counts people.
- R6 user SQL travels as base64 data, never as code.
- R7 every interface string is in a `messages.ts`, in en, de and es. Dataset content stays as stored.
- R8 landing and not-found pages. R9 nothing unfinished. R10 config from `.env`. R11 logs without SQL, questions or tokens. R12 fix what you break.

## Personas (docs/personas/)
- clinical-researcher — desktop, reads counts, little SQL.
- data-analyst — desktop, lives in the SQL editor.
- hiring-reviewer — opens the repo and has five minutes.
- phone-visitor — opens the live link on a phone, taps, writes no SQL.

## File map (detail in docs/dev-map.md)
- `apps/{shell,cohorts,query}` three separately built React apps. `packages/shared` their contract, styles and translation helper.
- `services/api` Node API. `services/kernel` Jupyter Kernel Gateway image. `services/web` image for the three apps. `services/gateway` Envoy in front of Supabase.
- `supabase/migrations` schema, cohorts, access. `scripts` setup and data load. `tests/{db,e2e}` tests that need the stack.
