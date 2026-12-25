# T-005 — Phone layout

**Requests (2026-12-24, verbatim):** "Mobile friendly is not live?" and, to the offer of a mockup for the sign-in, navigation, cohorts and query screens on phones: "yes, start on the mobile mockup".

**Track:** full (SPEC change: v1.2 lists mobile layout as out of scope), run in the main session under the owner's standing request for no sub-agents (see T-001).
**Persona:** `phone-visitor` (new; the three existing personas all use a desktop).
**Mockup:** `mockup.html`, version 1.2. The desktop layout does not change.

## Found on the live site
At 393 px wide the sign-in page is 617 px wide, and a tap on Sign in does not reach the button.

## Routing log
- 2026-12-24 persona written, mockup built in the main session. Waiting for the owner's approval.
- 2026-12-25 owner: "approve the mockup, update the spec and build it". Mockup promoted to `docs/mockups/` (1.2), SPEC v1.3, built in the main session.
- 2026-12-25 full gate PASS: 80 unit and service tests, 30 browser tests, 7 of them for phones.
- 2026-12-25 deployed to rwd.cs4dev.io. Sign-in, cohorts, detail, menu and a query run checked there at 390 px, and sign-in on desktop.
- 2026-12-25 CI failed: the filtered cohorts table was 11 px too wide at 320 px with Linux fonts. Its headings can now break, and the test also uses a long condition name.
