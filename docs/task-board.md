# Task Board — RWD Explorer

> Requirement-side registry. Active tasks, current stage, linked docs, delivery conclusions.
> Maintained by the PM. **Append-only**: never remove or reorder entries — only update
> stage/status. ONE task active at a time.

## Tracks
`solo: dev(gate) → done` · `fast: [mockup] → spec → dev → review∥qa → done` · `full: [mockup] → design → dev → review∥qa → done`
`[mockup]` = every fast/full task that adds or changes a screen or flow (GUI projects): personas named first (step 0), then a static-HTML mockup the human approves before any spec, design, or code.

## Active

(none)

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
- **Stage:** built, and deployed to rwd.cs4dev.io on 2026-12-24. Full gate PASS on 2026-12-24.
- **Delivered:** a `401` on a data request ends the local session and shows the sign-in form, instead of "The data service did not respond".
- **Artifacts:** `docs/tasks/T-002/`
- **Lesson:** changing the auth keys strands every signed-in browser. Test a key change with an old session, not only a fresh sign-in. An Intel build of Node on Apple silicon starts Google Chrome under Rosetta, and the browser tests then time out: `node -p process.arch` must print `arm64`.

### T-003 — Envoy as the local Supabase gateway (2026-12-24)
- **Stage:** built. Full gate PASS on 2026-12-24.
- **Delivered:** Envoy replaces the CLI's Kong on port 54321. Database, auth, keys and data are unchanged.
- **Artifacts:** `docs/tasks/T-003/`
- **Open:** rwd.cs4dev.io runs Supabase's own self-hosted stack and its full Envoy configuration, so local and live share the gateway, not the setup.
- **Lesson:** the Supabase CLI checks PostgREST through the gateway, and does not report an API address when Kong is excluded.

### T-004 — Run shortcut everywhere, question limit (2026-12-24)
- **Stage:** done, and deployed to rwd.cs4dev.io on 2026-12-24 with a limit of 10. SPEC v1.2. Full gate PASS.
- **Delivered:** ⌘ / Ctrl + Enter runs the SQL wherever the focus is, as in the approved mockup. `ASK_LIMIT_PER_HOUR` limits questions to Claude per visitor.
- **Artifacts:** `docs/tasks/T-004/`
- **Open:** the new German and Spanish texts have not been read by a native speaker.
- **Lesson:** the shortcut test pressed the keys inside the editor, so it could not notice that they did nothing elsewhere.

### T-005 — Phone layout (2026-12-25)
- **Stage:** built, and deployed to rwd.cs4dev.io on 2026-12-25. SPEC v1.3, mockup 1.2. Full gate PASS on 2026-12-25.
- **Delivered:** below 900 px a top bar with a Menu button replaces the sidebar, every page is one column, and drafts and results are scrolled into view.
- **Artifacts:** `docs/tasks/T-005/`, `docs/personas/phone-visitor.md`
- **Open:** checked in Chrome's phone mode only, not on a real iPhone or Android phone.
- **Lesson:** a long German heading overflowed at 320 px although the mockup fitted. Test the narrowest window in German, and with Linux fonts, which are wider than those on a Mac.

### T-006 — Compare GI bleeds after two drugs (2026-12-25)
- **Stage:** built, and deployed to rwd.cs4dev.io on 2026-12-25. SPEC v1.4, mockup 1.3. Full gate PASS on 2026-12-25.
- **Delivered:** a Kaplan-Meier comparison of GI bleeds after celecoxib or diclofenac, calculated by Python in the Jupyter kernel, with a chart, a table and the code that ran.
- **Artifacts:** `docs/tasks/T-006/`
- **Open:** the new German and Spanish texts have not been read by a native speaker.
- **Lesson:** a page can fit the window while a table inside it is wider than its card. Measure the card too.

### T-007 — Matched comparison and painkiller pathways (2026-12-25)
- **Stage:** built, and deployed to rwd.cs4dev.io on 2026-12-25. SPEC v1.5, mockup 1.4. Full gate PASS on 2026-12-25.
- **Delivered:** the drug comparison before and after propensity score matching, with the balance of the groups and a split by earlier ulcer, and a flow diagram of the order in which people started four painkillers. Ibuprofen and naproxen are now cohorts.
- **Artifacts:** `docs/tasks/T-007/`
- **Open:** the new German and Spanish texts have not been read by a native speaker.
- **Lesson:** equal totals can hide opposite differences. Look at the parts before saying that a gap is gone.

### T-008 — Analyses get their own page (2026-12-26)
- **Stage:** built, and deployed to rwd.cs4dev.io on 2026-12-26. SPEC v1.6, mockup 1.5. Full gate PASS on 2026-12-26.
- **Delivered:** a third menu item, Analyses, which leads to the comparison and the pathways. The cohort list no longer offers them. Their addresses are unchanged.
- **Artifacts:** `docs/tasks/T-008/`
- **Open:** the new German and Spanish texts have not been read by a native speaker.
- **Lesson:** a feature added where there was room, and not where it belongs, reads as clutter. Ask which menu item it answers to.
