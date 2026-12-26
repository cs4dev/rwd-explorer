# dev-map — RWD Explorer

> Read before writing code. Whoever changes the code keeps this current.

## Layout
```
apps/shell       :3000  sign-in, navigation, theme, language; loads the two apps below at run time
apps/cohorts     :3001  cohort list, condition filter, cohort detail, analyses (comparison, pathways)
apps/query       :3002  SQL editor, streamed results, Ask Claude
packages/shared         contract, base styles, translation helper, sign-in form, standalone host
services/api     :3003  checks the Supabase token, runs SQL in the kernel, asks Claude
services/kernel  :8888  Jupyter Kernel Gateway (this machine only)
services/web            one Dockerfile and nginx config for the three apps
services/gateway :54321 Envoy, in front of Supabase's Auth and PostgREST
supabase                migrations and config; Postgres on :54322
scripts                 init.sh (setup), load-omop.sh (sample data), create-demo-user.mjs
tests/db, tests/e2e     need the running stack; component tests sit in each app's test/ folder
vite.shared.ts          the one build setup, including what may reach a browser
```

## Where things live
- **Shell and app contract:** `packages/shared/src/contract.ts`. An app gets a signed-in client, language, its base address, its own path and a way to navigate. Add to it only when both sides need it.
- **Supabase gateway:** `services/gateway/envoy.yaml`, run by `docker-compose.yml`. The Supabase CLI starts everything else with `--exclude kong`, and checks PostgREST through Envoy, so `scripts/init.sh` starts Envoy first. Use `npm run setup`, not `supabase start`. Using another Supabase API needs a route here.
- **Rejected sessions:** `packages/shared/src/db.ts` signs out when a data request gets a `401`, which brings back the sign-in form.
- **Loading an app:** `apps/shell/src/remotes.ts` (addresses, retry) and `RemoteView.tsx` (failure and crash messages). The shell's build has no reference to either app.
- **New versions:** `apps/shell/src/versions.ts` compares each opened app's entry file with the one the page loaded. `UpdateBanner.tsx` offers the reload. Off under `npm run dev`, where every save would count. Relies on `services/web/nginx.conf` never caching entry files unchecked.
- **Who is in a cohort, and every count:** `supabase/migrations/*_cohorts.sql`. `apps/cohorts/src/data.ts` only asks. Do not count people in TypeScript.
- **Who may read:** `supabase/migrations/*_access.sql`. The query panel uses the role `query_reader`, which switches to `authenticated`, so both paths meet the same policies.
- **Running SQL:** `services/api/src/kernel.ts` (kernel pool, stop, time limit) → `services/kernel/rwd_query.py` (one statement, batches of rows) → `apps/query/src/api.ts` (reads the stream).
- **The comparison:** `services/kernel/rwd_compare.py` calculates, `GET /compare` in `server.ts` passes it on, `apps/cohorts/src/Compare.tsx` and `Chart.tsx` show it. The page prints the source of `propensity`, `match` and `kaplan_meier`, so keep those readable. The people are read in a fixed order, so the pairs never change between runs.
- **The menu:** `menu` in `apps/shell/src/routes.ts`. Cohorts and Analyses are one app, so a new analysis page also needs its path in `match` there, and a card in `apps/cohorts/src/Analyses.tsx`. Opened by itself on :3001, the cohorts app has no menu; its analyses are at `/analyses`.
- **Pathways:** the view `drug_pathway` in `supabase/migrations/*_pathways.sql` counts, `apps/cohorts/src/Pathways.tsx` draws. No kernel involved.
- **Claude prompt and answer format:** `services/api/src/ask.ts`. It returns text. It has no way to run anything. `ASK_LIMIT_PER_HOUR` limits questions per visitor address, in `server.ts`. It relies on exactly one proxy in front.
- **Styles:** tokens and common parts in `packages/shared/src/base.css`. Each app adds its own in `styles.css`, rendered as a `<style>` tag so it works in the shell and alone. The phone layout is the `@media (width < 900px)` block at the end of each style sheet. `apps/query/src/phone.ts` uses the same width.
- **Generated:** `packages/shared/src/database.types.ts`, by `npm run types` after a migration.

- **Micro-frontends, explained:** `docs/micro-frontends.html`, an interactive page that opens from disk. It quotes code, so update it when `remotes.ts`, `versions.ts` or `vite.shared.ts` change.

## Conventions
- New table: enable row-level security, add a select policy and grant select to `authenticated` in the same migration, and add it to `tests/db/access.test.ts`.
- New text: add the key in all three languages in that app's `messages.ts`. A missing one fails the type check.
- New setting: add it to `.env.example`. `npm run setup` copies it into an existing `.env`. Only names starting `PUBLIC_`, plus the two Supabase ones, reach a browser.
- Postgres sends rows in 8 KB pieces, so a few narrow rows from a slow query can arrive together.
- Name the acceptance criterion in the test title (`AC-5: …`). The gate checks that each has one.
- Run `bash harness/validate.sh` before calling anything done.
