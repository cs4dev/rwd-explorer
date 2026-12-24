# Task Board — RWD Explorer

> Requirement-side registry. Active tasks, current stage, linked docs, delivery conclusions.
> Maintained by the PM. **Append-only**: never remove or reorder entries — only update
> stage/status. ONE task active at a time.

## Tracks
`solo: dev(gate) → done` · `fast: [mockup] → spec → dev → review∥qa → done` · `full: [mockup] → design → dev → review∥qa → done`
`[mockup]` = every fast/full task that adds or changes a screen or flow (GUI projects): personas named first (step 0), then a static-HTML mockup the human approves before any spec, design, or code.

## Active
_None._

## Bugs spotted (not yet tasks)
<!-- Any role that finds an out-of-scope bug logs it here IMMEDIATELY (via the PM),
     then keeps working its task. Each entry graduates to a T-00X or gets closed. -->
_None._

## Done
(per task: Stage / Delivered / Artifacts docs/tasks/<id>/ / Lesson captured)

### T-000 — v1 build (2026-12-23)
- **Stage:** built locally, not published. Publishing waits for the owner's go-ahead (SPEC §8).
- **Delivered:** milestones 1 to 5 of the brief: data and access, cohorts app, query app and kernel, shell, Claude helper, Docker, README.
- **Open:** no draft from the real Claude API has been seen yet (no key was available). German and Spanish have not been read by a native speaker.
- **Lessons:** Postgres sends rows in 8 KB pieces. psycopg's `stream()` gives no column list for an empty result. The sample has 2,649 observation periods for people who are not in it.

### T-001 — "New version available" banner (2026-12-23)
- **Stage:** done locally, not published. SPEC v1.1.
- **Delivered:** the shell offers a reload when it or an opened app has a newer version. `docs/micro-frontends.html` explains it.
- **Artifacts:** `docs/tasks/T-001/`
- **Open:** the new German and Spanish texts have not been read by a native speaker.
- **Lesson:** a remote's `remoteEntry.js` changes whenever any of its code or styles change, and stays the same otherwise, so it serves as the version.

### T-002 — A rejected session leads back to sign-in (2026-12-24)
- **Stage:** built, and deployed to rwd.cs4dev.io on 2026-12-24. The full gate is red on this Mac: Google Chrome times out in the browser tests. All 23 pass in headless Chromium.
- **Delivered:** a `401` on a data request ends the local session and shows the sign-in form, instead of "The data service did not respond".
- **Artifacts:** `docs/tasks/T-002/`
- **Open:** find out why Google Chrome is slow under Playwright here.
- **Lesson:** changing the auth keys strands every signed-in browser. Test a key change with an old session, not only a fresh sign-in.

### T-003 — Envoy as the local Supabase gateway (2026-12-24)
- **Stage:** built. Same gate result as T-002: only the Google Chrome run is red on this Mac.
- **Delivered:** Envoy replaces the CLI's Kong on port 54321. Database, auth, keys and data are unchanged.
- **Artifacts:** `docs/tasks/T-003/`
- **Open:** rwd.cs4dev.io runs Supabase's own self-hosted stack and its full Envoy configuration, so local and live share the gateway, not the setup.
- **Lesson:** the Supabase CLI checks PostgREST through the gateway, and does not report an API address when Kong is excluded.
