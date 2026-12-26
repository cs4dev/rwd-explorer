# SPEC — RWD Explorer (v1.6, FROZEN 2026-12-26)

> The only source of truth for scope + behavior. Changes require a version bump
> (v1 → v1.1 …) with the changed sections listed — never an edit-in-place during
> implementation (RULES R2).
>
> **v1.1** (2026-12-23, task T-001): the shell offers a reload when a newer version is released. Changed: §2 item 9, §4 item 7, §8 AC-17.
>
> **v1.2** (2026-12-24, task T-004): questions to Claude can be limited per visitor. Changed: §5 `POST /ask`, §6.
>
> **v1.3** (2026-12-25, task T-005): phone layout. Changed: §2 item 10 and out of scope, §6, §8 AC-18 and AC-19.
>
> **v1.4** (2026-12-25, task T-006): a comparison of GI bleeds after two drugs, worked out in Python. Changed: §2 items 3 and 11 and out of scope, §4 item 8, §5 `GET /compare`, §8 AC-20 and AC-21.
>
> **v1.5** (2026-12-25, task T-007): the comparison before and after matching, and painkiller pathways. Changed: §2 items 3, 11 and 12, §4 items 1, 8 and 9, §5 `GET /compare`, §8 AC-2, AC-22 and AC-23.
>
> **v1.6** (2026-12-26, task T-008): analyses have their own page and menu item. Changed: §2 items 3, 11 and 12, §8 AC-18, AC-21 and AC-24.

## §1 Purpose
RWD Explorer is a small open-source web app for exploring a sample dataset in the OMOP common data model. A signed-in user browses cohorts, filters them by condition, runs read-only SQL through a Jupyter kernel, and can ask Claude to draft that SQL from a plain-English question. It is a learning capstone: a miniature of how a real-world-data analytics platform is put together.

## §2 Scope (v1)
In scope:
1. Supabase in Docker, loaded with the Eunomia GiBleed sample (OMOP CDM 5.3), with row-level security.
2. Sign-in with a seeded, read-only demo account.
3. Cohorts micro-frontend: cohort list, condition filter, cohort detail, and an Analyses page that leads to the comparison and the pathways.
4. Query micro-frontend: SQL editor, execution in a Jupyter kernel, streamed results, stop.
5. AI helper: question → SQL draft the user reviews before running.
6. Shell that composes both micro-frontends with Module Federation.
7. Light, dark and system theme. English, German and Spanish interface.
8. Docker images, README, public repository.
9. A banner that offers a reload when a newer version of the shell or an opened micro-frontend is released.
10. A phone layout for every screen.
11. One fixed comparison, under Analyses: first GI bleed within 90 days of starting celecoxib or diclofenac, calculated in the kernel and shown as a chart and a table, for everyone and for matched pairs.
12. Painkiller pathways, under Analyses: the order in which people started celecoxib, diclofenac, ibuprofen and naproxen, as a flow diagram and a table.

Out of scope: saving or editing cohorts, charts of query results, analyses that a user writes or configures, query history, schema browser, export, cloud deployment, datasets other than the Eunomia sample, self-service sign-up, translating dataset content.

## §3 Domain model
- OMOP tables, in schema `public`, columns as in CDM 5.3: `person`, `observation_period`, `visit_occurrence`, `condition_occurrence`, `observation`, `drug_exposure`, `drug_era`, `concept`, `cohort_definition`, `cohort`.
- A *cohort* is a set of `person_id`s with a start and end date. Its definition is the SQL stored in `cohort_definition.cohort_definition_syntax`.
- Counts are always **distinct people**, never records, unless the label says "rows".
- Dates are shown as ISO 8601 (`YYYY-MM-DD`) in every language.

## §4 Core behavior
1. **Cohort build (FROZEN).** `build_cohorts()` executes each `cohort_definition_syntax` and is the only writer of `cohort`. Cohorts: 1 Celecoxib (first `drug_era` of concept 1118084), 2 Diclofenac (1124300), 3 GI bleed (first `condition_occurrence` of 192671), 4 NSAIDs (first `drug_era` of 1118084 or 1124300), 5 Ibuprofen (1177480), 6 Naproxen (1115008).
2. **Condition count.** For cohort *c* and concept *k*: distinct people in *c* with any `condition_occurrence.condition_concept_id = k`, at any time. Share = count ÷ people in *c*, rounded to a whole percent.
3. **Read-only.** The database refuses writes from every application role. Interface checks are a courtesy, never the control.
4. **One access policy.** SQL from the query panel runs as the same `authenticated` role as Supabase requests, so the same row-level security applies.
5. **Query run.** One statement per run. Rows stream as they are read. At most 1,000 rows are returned, and a cut-off is reported. A run ends after 30 s at the latest. Stop cancels the statement in the database, not only in the browser.
6. **Drafts never run by themselves.** A draft reaches the kernel only through the same Run action as hand-written SQL.
7. **Releases.** Each app's version is the files its own server has now. No version number is stored anywhere. While the page is open, the shell compares each opened app's entry file with the one it loaded: every minute while the tab is visible, and on returning to the tab. The page never reloads by itself. A server that does not answer is not a new version.
8. **Comparison.** People are those in cohorts 1 and 2, followed from `cohort_start_date` until the first of: their entry in cohort 3, the last end of their observation periods, or day 90. People whose observation ends before the start are left out, and the page says how many. The share with a bleed is 1 minus the Kaplan-Meier estimate, with a 95% log-log confidence interval. The groups are compared with a log-rank test. The page always says that the people are synthetic. The request carries no code and no choices. The answer holds two views, and the page starts on the first:
   - *Before matching*: everyone above.
   - *After matching*: pairs of one person from each group. A logistic regression gives everyone a score for how likely they were to get celecoxib, from sex, age and year at the first dose, and each condition recorded before it that 2% to 98% of people had. From the highest score down, each person on diclofenac gets the closest unused person on celecoxib, at most 0.2 standard deviations of the score away. Others are left out.
   Each view also shows how alike the groups are (a trait differs clearly when its standardized difference is over 0.1) and the result for people with and without an earlier peptic ulcer (4027663), because the totals hide that the two differ in opposite directions. The page says that this split was chosen after seeing the data.
9. **Pathways.** For each person in cohorts 1, 2, 5 or 6: the drugs in order of `cohort_start_date`. The database counts people per order. The page says that this shows order, not reasons.

## §5 API surface
All under the API service. Every route except `/health` requires a valid Supabase access token.
- `GET /health` → `{ ok }`. No auth.
- `GET /capabilities` → `{ ask: boolean }`. True when a Claude key is configured.
- `POST /query` `{ sql }` → NDJSON events: `columns`, `rows`, then exactly one of `done { rowCount, truncated, elapsedMs }` or `error { kind: "sql" | "blocked" | "timeout" | "offline", message }`. Aborting the request cancels the query.
- `GET /compare` → `{ days, before, after, traits, leftOut, elapsedMs, code }`. `before` and `after` hold `{ groups: [{ name, people, followed, curve }], p, uneven, alike: [{ trait, values }], withoutUlcer, withUlcer }`, and the last two hold `{ groups, p }`. `curve` holds `[day, share, low, high]`. `code` is the source of the functions that ran. Answers 503 `offline` when the kernel or the database does not answer.
- `POST /ask` `{ question, language }` → `{ sql, explanation }`. Answers 429 `ask_limit` when the visitor has used up the hour's questions.
The browser reads cohorts directly from Supabase with the generated client. It never talks to the kernel gateway or to Claude.

## §6 Constraints
Languages: `en`, `de`, `es`. Row limit 1,000. Time limit 30 s. SQL length limit 20,000 characters. Question length limit 1,000 characters. Questions per visitor and hour: no limit unless `ASK_LIMIT_PER_HOUR` is set. Window width from 320 px. Below 900 px the phone layout applies: a top bar with a Menu button instead of the sidebar, and one column.

## §7 Stack
TypeScript, React, Module Federation, Supabase (PostgreSQL, Auth, PostgREST), Node, Jupyter Kernel Gateway with a Python kernel, Claude API, Docker.

## §8 Acceptance criteria
Mockup `docs/mockups/index.html` and this plan approved by the owner on 2026-12-23: "ok approve. Lets build it fully local first". Publishing the repository therefore waits for a separate go-ahead.

- AC-1 One setup command starts Supabase in Docker and loads the sample: 2,694 people, 80 distinct recorded conditions. [non-visual]
- AC-2 Six cohorts are built from the data with 1,844, 850, 479, 2,694, 1,451 and 959 people, and are listed. [screen: cohorts]
- AC-3 Row-level security: a signed-out request reads no rows, a signed-in user can read, and nobody can insert, update or delete. [non-visual]
- AC-4 The demo account signs in; a wrong password shows an error and keeps what was typed. [screen: sign-in, sign-in-error]
- AC-5 Choosing a condition shows the people count and share per cohort, equal to direct SQL. [screen: cohorts-filtered]
- AC-6 A cohort shows its size, share female, median age at entry, most common conditions and a paged people list. [screen: cohort-detail]
- AC-7 "No such condition" and "could not load" are clearly different messages. [screen: cohorts-empty, cohorts-error]
- AC-8 SQL runs in the Jupyter kernel, rows stream in, and Stop also cancels the statement in the database. [screen: query, query-running]
- AC-9 Results state row count and time, and say when they are cut off at 1,000 rows. [screen: query-result]
- AC-10 Database errors appear word for word, writes are refused, and the SQL is kept in every failure. [screen: query-error, query-blocked, query-offline]
- AC-11 The two micro-frontends build and are served separately, and either works while the other is down. [screen: panel-unavailable]
- AC-12 Claude drafts SQL with an explanation, marked as not run, and it runs only when the user runs it. [screen: ask-draft]
- AC-13 Without a Claude key everything else works and the helper says what it needs. [screen: ask-unavailable]
- AC-14 A fresh clone runs in Docker by following the README. [non-visual]
- AC-15 Light, dark and system theme can be chosen and are remembered. [screen: cohorts, query]
- AC-16 The interface is complete in English, German and Spanish; a missing translation fails the gate. [screen: sign-in, cohorts, query]
- AC-17 When the shell or an opened micro-frontend has a newer version, a banner names it and offers Reload and Later. Reload brings the new version and keeps the sign-in, filter and SQL. Later hides it until the next release. [screen: cohorts-update, query-update]
- AC-18 On a phone no page scrolls sideways, buttons and links can be tapped, fields do not make the page zoom, and the Menu button opens the dataset facts, account, language, theme and sign-out. [screen: sign-in, sign-in-error, cohorts, analyses, cohort-detail, query]
- AC-19 On a phone the answer to a tap is on screen: choosing a condition clears the search and folds the list to it, a draft and a result are scrolled into view, and a wide result scrolls inside its own box. [screen: cohorts-filtered, ask-draft, query-result]
- AC-20 The comparison runs in the Jupyter kernel and shows 19.8% of 1,800 people on celecoxib and 15.0% of 830 on diclofenac, with intervals, the log-rank p-value, a caution, a chart that can be read day by day with mouse, finger or keyboard, the same numbers in a table, and the code that ran. [screen: compare, compare-running]
- AC-21 When the kernel or the API is down, the comparison says so and offers a retry, and the cohort list and the pathways still work. [screen: compare-offline]
- AC-22 After matching, the comparison shows 15.0% and 15.1% of 824 pairs, that 5 of 50 characteristics differed clearly before and none after, and the result with and without an earlier peptic ulcer. The switch works with mouse, finger and keyboard. [screen: compare]
- AC-23 Pathways shows that 30%, 51% and 19% of people started one, two and three of the four painkillers, a flow diagram whose bands can be read by pointing or tapping, and all 22 orders in a table. When the data cannot be loaded it says so and offers a retry. [screen: pathways]
- AC-24 The menu shows Cohorts, Analyses and Query. Analyses lists the comparison and the pathways. Both show Analyses as the current place in the menu and link back to it. The cohort list no longer offers them. Their addresses are unchanged. [screen: analyses, cohorts, compare, pathways]

`bash harness/validate.sh` exiting 0 is the final criterion.

## §9 Glossary
- **RWD** real-world data: health data from routine care. The sample here is synthetic.
- **OMOP CDM** the standard table layout for such data. **Concept** a coded clinical term with an integer id.
- **Eunomia** OHDSI's sample datasets. **GiBleed** the one used here.
- **Kernel gateway** Jupyter server that runs code in kernels over HTTP and WebSocket, without notebooks.
- **Shell / remote** the host page, and a separately built app it loads at run time.
