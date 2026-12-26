# T-008 — Analyses get their own page

**Request (2026-12-26, verbatim):** "feels weird to put it inside here" (about the two analysis cards under the cohort list), "yes, mock up the Analyses page".

**Track:** full (SPEC change: new screen and navigation), run in the main session under the owner's standing request for no sub-agents (see T-001).
**Personas:** `clinical-researcher`, `phone-visitor`, `hiring-reviewer`, `data-analyst`.
**Mockup:** `mockup.html`, version 1.5.

## For the build, once approved
- Keep the code in the cohorts micro-frontend. The shell gets a third menu item.
- `/cohorts/compare` and `/cohorts/pathways` keep working, because they have been shared.
- Three menu items must fit a 320 px wide phone in German and Spanish.
- README screenshots of the cohort list and the tour need an update.

## Routing log
- 2026-12-26 built the mockup in the main session. Waiting for the owner's approval.
- 2026-12-26 the owner approved mockup 1.5. SPEC v1.6, then built in the main session.
- 2026-12-26 the owner asked whether to drop the analyses, then chose to keep them and finish the page.
- 2026-12-26 full gate PASS: 86 unit and service tests, 35 browser tests, none skipped. The menu fits from 320 px in all three languages, without its icons below 380 px. README screenshots retaken.
- 2026-12-26 committed as `a22746f` and deployed the shell and cohorts apps to rwd.cs4dev.io. No migration.
