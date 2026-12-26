# RWD Explorer

[![harness-gate](https://github.com/cs4dev/rwd-explorer/actions/workflows/harness-gate.yml/badge.svg?branch=main)](https://github.com/cs4dev/rwd-explorer/actions/workflows/harness-gate.yml)
[![Licence: Apache 2.0](https://img.shields.io/badge/licence-Apache_2.0-blue)](LICENSE)

Explore real-world data (RWD), the health data that comes from routine care. Browse patient cohorts, filter them by condition, query the database with SQL, and have Claude draft that SQL from a question.

**[Try the live demo](https://rwd.cs4dev.io)**, on a computer or a phone. Choose **Sign in**: the read-only demo account is already filled in.

It is a small version of how a health data analytics platform is put together, all running in Docker on your computer:

- **OMOP/OHDSI data**, the standard model for observational health research
- **Supabase/Postgres and SQL**, with cohorts defined in SQL and access enforced by the database
- **A React micro-frontend shell** that loads two separately built apps at run time ([how it works](#how-it-fits-together))
- **Jupyter kernel execution**: SQL with rows streamed back as they are read, and a matched drug comparison in Python
- **An AI-assisted query helper** that drafts SQL with Claude for you to review and run

![Six cohorts, with the number of people in each who ever had acute bronchitis](docs/images/cohorts.png)

> **Every person in it is synthetic.** The data is the public [Eunomia GiBleed](https://github.com/OHDSI/EunomiaDatasets) sample: 2,694 made-up people in the [OMOP common data model](https://ohdsi.github.io/CommonDataModel/). This is a learning project, not a medical tool.

## Run it

You need Docker (running, with about 1 GB of memory free), Node 22 or later, and `unzip`. It is tested on macOS and Linux.

```bash
git clone https://github.com/cs4dev/rwd-explorer.git
cd rwd-explorer
npm run setup                  # packages, Supabase in Docker, the sample data, a demo account
docker compose up -d --build   # the app
```

Open <http://localhost:3000> and choose **Sign in**. The demo account is already filled in: `demo@rwd-explorer.local`, password `demo-password`. It can only read.

## See it in five minutes

1. **Filter the cohorts.** Pick a condition to see how many people in each cohort ever had it. Open a cohort for its profile and its people.
2. **Compare two drugs.** Go to **Analyses** and choose **Compare**. More people had a GI bleed after celecoxib than after diclofenac. Then choose **After matching**, which compares only people who were alike beforehand, and the gap goes away. Python in the Jupyter kernel works this out, and the page shows the code that ran.
3. **Follow the painkillers.** Back on **Analyses**, choose **Show** to see which painkiller people started with and what they started next.
4. **Run a query.** Go to **Query** and choose **Run SQL**. Rows appear as they are read, and Stop cancels the statement in the database itself.
5. **Try to break it.** Run `delete from person`. PostgreSQL refuses, and its own message is shown.
6. **Take a part away.** Run `docker compose stop cohorts` and reload. Query still works, and the Cohorts and Analyses pages name the command that brings them back.
7. **Switch language and theme.** English, German or Spanish, light or dark.

![The comparison after matching: 15.0% and 15.1% of 824 pairs had a GI bleed](docs/images/compare.png)

![Painkiller pathways: a flow diagram of the first, second and third painkiller people started](docs/images/pathways.png)

![A SQL query and its results](docs/images/query.png)

On a phone, a top bar replaces the sidebar and every page is one column:

<p>
  <img src="docs/images/phone-cohorts.png" width="32%" alt="On a phone: the chosen condition above the cohorts and their counts">
  <img src="docs/images/phone-cohort.png" width="32%" alt="On a phone: one cohort, with its size, share of women, median age and most common conditions">
  <img src="docs/images/phone-query.png" width="32%" alt="On a phone: the Run SQL button with the query results below it">
</p>

### Turn on "Ask Claude" (optional)

Everything else works without it. Create an API key at <https://platform.claude.com/>, put it in `.env` as `ANTHROPIC_API_KEY=...`, then run `docker compose up -d api`.

Your question and the list of 80 condition names go to the Claude API. Rows from the database do not. Claude's answer lands in the editor as a draft with an explanation, and nothing runs until you run it.

### Stop it

```bash
docker compose down
npx supabase stop              # keeps the data; add --no-backup to delete it
```

To start again, run `npm run setup` and then `docker compose up -d`.

## How it fits together

```mermaid
---
config:
  layout: dagre
  flowchart:
    curve: basis
    wrappingWidth: 300
---
flowchart TB
  subgraph browser["React micro-frontends, in the browser"]
    shell["<b>Shell</b> :3000<br/>sign-in, navigation"]
    cohorts["<b>Cohorts app</b> :3001<br/>cohorts, pathways, comparison"]
    query["<b>Query app</b> :3002<br/>SQL and questions"]
    shell -. "Module Federation" .-> cohorts & query
  end

  subgraph supabase["Supabase"]
    envoy["<b>Envoy gateway</b> :54321"]
    auth["<b>Auth</b><br/>who you are"]
    rest["<b>PostgREST</b><br/>tables over HTTP"]
    db[("<b>PostgreSQL</b><br/>OMOP common data model<br/>cohorts and pathways in SQL<br/>row-level security")]
    envoy --> auth & rest
    auth --> db
    rest -- "read only" --> db
  end

  api["<b>API</b> :3003<br/>Node, checks the sign-in"]
  claude(["<b>Claude API</b><br/>only drafts SQL"])
  kernel["<b>Jupyter kernel</b><br/>runs SQL, and matching<br/>and survival analysis in Python"]

  shell -- "sign-in" --> envoy
  cohorts -- "cohorts and pathways" --> envoy
  cohorts -- "compare two drugs" --> api
  query -- "SQL or a question" --> api
  api -- "question" --> claude
  api -- "SQL or comparison" --> kernel
  kernel -- "read only" --> db
  kernel ~~~ claude

  classDef app fill:#234fc9,stroke:#234fc9,color:#fff
  classDef service fill:#12244a,stroke:#48608a,color:#fff
  classDef data fill:#0f766e,stroke:#0f766e,color:#fff
  classDef outside fill:#9a5b00,stroke:#9a5b00,color:#fff
  classDef group fill:none,stroke:#7e93b8
  class shell,cohorts,query app
  class envoy,auth,rest,api,kernel service
  class db data
  class claude outside
  class browser,supabase group
```

| Part | What it shows |
|---|---|
| [`apps/shell`](apps/shell), [`apps/cohorts`](apps/cohorts), [`apps/query`](apps/query) | Three React apps, each with its own build, server and container. The shell finds the other two at run time through Module Federation, and offers a reload when one has a newer version. Each also runs alone at its own address. |
| [`packages/shared/src/contract.ts`](packages/shared/src/contract.ts) | All that the shell and the two apps agree on. |
| [`supabase/migrations`](supabase/migrations) | OMOP tables, cohorts built from SQL definitions, painkiller pathways, row-level security. |
| [`services/gateway`](services/gateway) | Envoy, the one address for sign-in and cohort data. |
| [`services/kernel`](services/kernel), [`services/api/src/kernel.ts`](services/api/src/kernel.ts) | SQL runs in a Jupyter kernel, and rows stream back as they are read. |
| [`services/kernel/rwd_compare.py`](services/kernel/rwd_compare.py) | The comparison: propensity score matching, a check that the groups are alike, Kaplan-Meier curves with confidence intervals, and a log-rank test. `scikit-learn` and `lifelines` give the same numbers. |
| [`services/api/src/ask.ts`](services/api/src/ask.ts) | Claude turns a question into SQL plus an explanation. |

For how the three apps load each other, open [`docs/micro-frontends.html`](docs/micro-frontends.html) from your copy in a browser. It is an interactive explanation.

### Why a query cannot change anything

The query box takes any SQL, so nothing depends on inspecting it.

- **The database decides.** The kernel signs in with its own database role that owns nothing and can only switch to the role a signed-in user has. That role has `select` and row-level security, and no more.
- **Runs are limited.** A run ends after 30 seconds and returns at most 1,000 rows.
- **The kernel is kept private.** Its gateway can run any code, so it listens on this machine only, needs a token, and only the API has it.

This setup is for your own computer. The demo password is public, so do not put it on the internet as it is. The live demo adds a reverse proxy with HTTPS in front. It opens only the addresses the app needs, blocks changes to the shared account, and limits each visitor to 10 questions to Claude per hour.

## Work on it

```bash
docker compose stop shell cohorts query api
npm run dev                    # same addresses, reloads on save
```

| Check | Command |
|---|---|
| Services and components | `npm test` |
| The whole app in Chrome | `npm run test:e2e` |
| Everything, including the Docker build | `bash harness/validate.sh` |

The last one decides whether a change is done, and CI runs the same script. On an Apple silicon Mac, `node -p process.arch` must print `arm64`. An Intel build of Node makes Chrome so slow that the browser tests time out.

The project was built with AI, inside written limits: [`SPEC.md`](SPEC.md) says what the app does, [`RULES.md`](RULES.md) what must stay true, and [`docs/dev-map.md`](docs/dev-map.md) where things live.

To report a bug or propose a change, see [`CONTRIBUTING.md`](CONTRIBUTING.md).

## The data

`npm run setup` downloads the sample from a fixed commit and checks its SHA-256. It is not in this repository. Two things about it are worth knowing:

- 2,649 of its 5,343 observation periods belong to people who are not in the sample. They are left out.
- `observation_id` and `drug_exposure_id` contain duplicates, so they are not primary keys here.

## Licence

[Apache License 2.0](LICENSE). The Eunomia sample is by OHDSI, also under Apache 2.0.
