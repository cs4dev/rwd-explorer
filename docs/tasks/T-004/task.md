# T-004 — Run shortcut everywhere, question limit

**Requests (2026-12-24, verbatim):** "the shortcut does not work". And, to the offer of a limit "such as 10 questions per hour per visitor": "Good idea".

**Track:** full (SPEC change), run in the main session under the owner's standing request for no sub-agents (see T-001).
**Mockup:** none. The shortcut now matches the approved mockup, and the limit uses the existing error note.

## Acceptance
- ⌘ / Ctrl + Enter runs the SQL wherever the focus is, except in the question box.
- With `ASK_LIMIT_PER_HOUR` set, a visitor's further questions get 429 `ask_limit` without reaching Claude, and a made-up `X-Forwarded-For` does not help. Unset means no limit.
- The message says that SQL can still be written and run, in all three languages.

## Routing log
- 2026-12-24 built in the main session.
- 2026-12-24 full gate PASS: 80 unit and service tests, 23 browser tests. Deployed to rwd.cs4dev.io, and both changes checked there.
