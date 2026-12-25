# T-006 — Compare GI bleeds after two drugs

**Request (2026-12-25, verbatim):** "Wants to know how can we justify the kernel". And "yes" to the offer to start a mockup of one Python analysis that only a kernel can do well: a Kaplan-Meier curve of GI bleeds after starting celecoxib or diclofenac.

**Track:** full (SPEC change: v1.3 lists result charts as out of scope), run in the main session under the owner's standing request for no sub-agents (see T-001).
**Personas:** `clinical-researcher` first, then `phone-visitor`, `hiring-reviewer` and `data-analyst`.
**Mockup:** `mockup.html`, version 1.3.

## Limits
- A fixed analysis that we write. Visitors cannot send Python, because the live site is public.
- Who is in a cohort still comes only from `cohort` (RULES R5). Python works out the timing, not the membership.

## Routing log
- 2026-12-25 checked the data, built the mockup in the main session. Waiting for the owner's approval.
- 2026-12-25 the owner approved mockup 1.3. SPEC v1.4 (section 4.8, `GET /compare`, AC-20, AC-21), then built in the main session.
- 2026-12-25 checked the statistics against the `lifelines` library: same shares, intervals and p-value (celecoxib 19.8%, diclofenac 15.0%, p = 0.004).
- 2026-12-25 looked at the built page. Fixed the table, which was wider than its card at 320 px with wide fonts, and "It took 0.0 s", which now gives milliseconds. The mockup shows seconds.
- 2026-12-25 committed as `8c7309d` and deployed to rwd.cs4dev.io.
