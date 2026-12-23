# Persona — Clinical researcher

**Who:** Epidemiologist or clinician-scientist. Knows medicine and study design well, and reads SQL slowly but rarely writes it.

**Device + viewport:** Desktop, 1280px wide or more, mouse and keyboard  ·  mockup `data-device`: desktop

## Context of use
- Works in short sessions between meetings: the current filter and cohort must be obvious at a glance.
- Judges numbers before trusting them: every count says what it counts (people, not records).
- Cannot tell bad SQL from good at speed: AI drafts come with a plain-English explanation and never run by themselves.

## Top tasks (in order of frequency)
1. Find a cohort and see how many people in it have a given condition.
2. Open a cohort and check who is in it: age, sex, common conditions.
3. Ask a question in plain English, review the drafted SQL, run it, read the table.

## Words they use / avoid
- "people", "cohort", "condition". Avoid "rows", "kernel", "remote", "RLS" on researcher-facing screens.

## Must never happen
- A query they did not review runs in their name.
- An empty result that looks like an error, or an error that looks like zero people.
