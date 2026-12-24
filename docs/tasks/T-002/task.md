# T-002 — A rejected session leads back to sign-in

**Request (2026-12-24, verbatim):** "fix 401 and commit"

**Track:** fast (bugfix), run in the main session under the owner's standing request for no sub-agents (see T-001).
**Mockup:** none. No screen or flow is added; the existing sign-in form is shown.

## Problem
After the server's signing keys changed, a browser with an older session got `401` for every data request. The app said "The data service did not respond", and Try again sent the same rejected token.

## Acceptance
- A `401` on a data request ends the local session and shows the sign-in form. The condition filter in the address is kept.
- Other failures still show the existing message.
- A late `401` for an older token does not end a newer session.

## Where it lands
`packages/shared/src/db.ts`, the one place that creates the client. The Query app keeps its own "Your sign-in has expired" message, because its requests go to the API.

## Routing log
- 2026-12-24 built in the main session, with `packages/shared/test/db.test.ts` and a browser test in `tests/e2e/shell.spec.ts`.
- 2026-12-24 full gate FAIL, on browser tests only: 22 of 23 timed out in Google Chrome on the owner's Mac, where sign-in alone took 14 s. The same timeouts were there before this change. Everything else passed, with 77 unit and service tests.
- 2026-12-24 the same 23 browser tests against the same containers, in Playwright's headless Chromium with the default timeouts: all pass in 7 s.
- 2026-12-24 deployed to rwd.cs4dev.io. Checked there with a real token whose signature was broken: sign-in form shown, filter kept. The same check failed on the previous build.
- 2026-12-24 full gate PASS after replacing the Mac's Intel build of Node 22 with the arm64 one. The timeouts came from Google Chrome running under Rosetta.
