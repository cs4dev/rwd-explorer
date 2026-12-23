# T-001 — "New version available" banner

**Request (2026-12-23, verbatim):** "add a new version available reload banner"

**Track:** fast, with mockup. It changes what every signed-in screen can show.
**Personas:** clinical-researcher, data-analyst, hiring-reviewer.
**SPEC:** new behaviour, so v1 becomes v1.1 after the mockup is approved.

## Facts the design rests on
- Moving between Cohorts and Query reuses the code in memory, so only a page reload brings a new version.
- A reload keeps the sign-in, the condition filter (in the address) and the typed SQL (session storage). It loses query results, a running query and an undrafted question.

## Routing log
- 2026-12-23 mockup v1.1 started. No sub-agents, by the owner's standing request.
- 2026-12-23 mockup ready, `check-mockup.sh` passes. Shown to the owner.
- 2026-12-23 owner approved the mockup: "approve and add this into the HTML of micro frontend". Promoted to `docs/mockups/` as v1.1.
- 2026-12-23 SPEC v1.1 written (AC-17). Development started in the main session.
- 2026-12-23 built: `versions.ts`, `UpdateBanner.tsx`, tests, SPEC AC-17 in the gate. Also a "How does a new version arrive?" section in `docs/micro-frontends.html`.
- 2026-12-23 full gate PASS: 74 unit and service tests, 22 browser tests. No separate reviewer, by the owner's request for no sub-agents.
- 2026-12-23 real release: a changed Cohorts was deployed while a page was open. Old version kept while switching apps, banner by itself after 56 s, new version after a reload with the filter kept. Original put back.
