# Persona — Data analyst

**Who:** Real-world-data analyst. Fluent in SQL and the OMOP common data model, and writes queries all day.

**Device + viewport:** Desktop, wide screen, keyboard first  ·  mockup `data-device`: desktop

## Context of use
- Iterates quickly: edit, run, read, edit. Run is a keyboard shortcut and the SQL is never lost.
- Runs heavy queries by accident: a running query shows progress and can be stopped.
- Checks results against other tools: row count, elapsed time and truncation are always stated.

## Top tasks (in order of frequency)
1. Write or paste SQL and run it.
2. Fix a query from the database's own error message.
3. Look up a cohort or condition concept id to use in a query.

## Words they use / avoid
- OMOP table and column names exactly as in the CDM (`condition_occurrence`, `concept_id`). No friendly renames.

## Must never happen
- A result is silently cut short.
- An error hides the database's message, or wipes the SQL they typed.
