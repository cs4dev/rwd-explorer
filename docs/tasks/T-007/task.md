# T-007 — Matched comparison and painkiller pathways

**Request (2026-12-25, verbatim):** "could we expose the kernel to the vistors?", "perhaps option 2" (a fixed analysis with choices), "perhaps not jus these two drug?", "rather than compare two drugs, what else can researchers do?", "I really like treatment paths and match comparsion", "yes, mock up both pages".

**Track:** full (SPEC change: new screen, and the comparison changes), run in the main session under the owner's standing request for no sub-agents (see T-001).
**Personas:** `clinical-researcher` first, then `phone-visitor`, `hiring-reviewer` and `data-analyst`.
**Mockup:** `mockup.html`, version 1.4.

## Limits
- Visitors cannot send Python, because the live site is public.
- The comparison stays on celecoxib and diclofenac. The other pairs of the four painkillers stay unbalanced on 3 to 12 characteristics after matching, and most lose the majority of their people.
- Pathways covers celecoxib, diclofenac, ibuprofen and naproxen, the painkillers people start at a similar age (median 32 to 45).

## For the build, once approved
- Ibuprofen and naproxen need cohort definitions (RULES R5), so the Cohorts page will list 6 cohorts instead of 4, and the live database needs a migration.
- Pathways needs no kernel. The database can work it out in SQL and serve it like the cohort counts.
- The trial matching took about 4 seconds in plain Python. The page needs it faster, for example with numpy, or worked out once and kept.
- Check the matching against an established library, as T-006 did with `lifelines`.

## Routing log
- 2026-12-25 drafted choices of sex, age and days, then of drugs and condition. Both were dropped when the owner chose matching and pathways.
- 2026-12-25 tried both on the sample, built the mockup in the main session. Waiting for the owner's approval.
- 2026-12-25 the owner approved mockup 1.4. SPEC v1.5, then built in the main session. The mockup's cohort list still shows four cohorts, and the app shows six.
- 2026-12-25 checked against `scikit-learn` (scores within 0.000001) and `lifelines` (shares, intervals and p-values within 0.000002), for everyone, the pairs and both ulcer groups. Shuffling the people 60 times gave the same result. With numpy it takes about 0.15 seconds.
- 2026-12-25 committed as `17e2b8e`. Backed up the live database, ran the migration and deployed to rwd.cs4dev.io.
