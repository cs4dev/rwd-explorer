# RULES — RWD Explorer Harness

> Foundational constraints for any AI (or human) writing code in this repo.
> Rules are the **bottom line**, not a tutorial. *How* to do fixed actions lives in `harness/skills/`. *Whether* the work passes lives in `harness/validate.sh`.

## R1 — Definition of Done (the core gate)
A task is complete only when, in order: `npm run typecheck` exits 0; `npm run lint` exits 0 with zero warnings; `npm test` passes 100% with zero skipped; `bash harness/validate.sh` exits 0. "I believe it's fine" is not completion.

## R2 — SPEC is law
`SPEC.md` (FROZEN v1) defines scope. Do not build anything outside SPEC §2 or silently reinterpret it. A change to behavior requires a new SPEC version.

## R3 — The database enforces access
Read-only access and row-level security live in Postgres grants and policies. Never rely on the interface, the API or SQL parsing to stop a write. Every table in `public` has row-level security enabled.

## R4 — The browser never reaches the kernel or Claude
The kernel gateway can run any code and the Claude key is a secret. Only `services/api` talks to either. Neither address nor key appears in anything under `apps/` or `packages/`.

## R5 — One definition per cohort
A cohort is defined once, in `cohort_definition.cohort_definition_syntax`, and built only by `build_cohorts()`. No application code re-implements who is in a cohort or how people are counted.

## R6 — User SQL is data
SQL reaches the kernel as an encoded value passed to a fixed function, never concatenated into Python code or into other SQL.

## R7 — Every string is translated
Interface text lives in the message files, in English, German and Spanish. Dataset content, SQL and database messages are shown as stored.

## R8 — Standard landing + not-found pages
The shell registers a landing view at the root route and a catch-all not-found view. An unknown route is never a blank screen.

## R9 — No placeholder implementations
No stubs, hardcoded demo returns, or `TODO: implement` presented as complete. A feature is built in full or reported as NOT done.

## R10 — No hardcoded config or secrets
Config comes from the environment (root `.env`, created from `.env.example`). The demo account is public by design; everything else secret stays out of git.

## R11 — Structured logging only
No bare `console` or `print` in production code. The API logs through Fastify's logger, without SQL text, questions or tokens.

## R12 — Baseline honesty and artifact ownership
Any failure or warning **you introduce** is yours to fix. A downstream role does not edit an upstream artifact (SPEC, design, dev-map); raise a blocker instead.
