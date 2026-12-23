# RWD Explorer

A small web app for exploring real-world data (RWD), the health data that comes from routine care. You can browse patient cohorts, filter them by condition, query the database with SQL, and have Claude draft that SQL from a question.

**Every person in it is synthetic.** The data is the public [Eunomia GiBleed](https://github.com/OHDSI/EunomiaDatasets) sample: 2,694 made-up people in the [OMOP common data model](https://ohdsi.github.io/CommonDataModel/). This is a learning project, not a medical tool.

![Cohorts, with the number of people in each who ever had acute bronchitis](docs/images/cohorts.png)

![A SQL query and its results](docs/images/query.png)

## Run it

You need Docker (running, with about 1 GB of memory free), Node 22 or later, and `unzip`. It is tested on macOS.

```bash
npm run setup                  # Supabase in Docker, the sample data, a demo account
docker compose up -d --build   # the app
```

Open <http://localhost:3000>. The demo account is already filled in: `demo@rwd-explorer.local`, password `demo-password`. It can only read.

The interface comes in English, German and Spanish, with a light and a dark theme.

### Turn on "Ask Claude" (optional)

Everything else works without it. Create an API key at <https://platform.claude.com/>, put it in `.env` as `ANTHROPIC_API_KEY=...`, then run `docker compose up -d api`.

Your question and the list of 80 condition names go to the Claude API. Rows from the database do not. Claude's answer lands in the editor as a draft with an explanation, and nothing runs until you run it.

### Stop it

```bash
docker compose down
npx supabase stop              # keeps the data; add --no-backup to delete it
```

## How it fits together

```mermaid
flowchart LR
  subgraph Browser
    Shell["Shell :3000"] -- loads at run time --> Cohorts["Cohorts app :3001"]
    Shell -- loads at run time --> Query["Query app :3002"]
  end
  Cohorts -- generated client --> Supabase
  Query -- SQL or a question --> API["API :3003"]
  API -- WebSocket --> Kernel["Jupyter kernel gateway"]
  API -- question --> Claude["Claude API"]
  Kernel -- SQL --> Postgres
  Supabase --> Postgres[("PostgreSQL, OMOP tables")]
```

| Part | What it shows |
|---|---|
| [`apps/shell`](apps/shell), [`apps/cohorts`](apps/cohorts), [`apps/query`](apps/query) | Three React apps, each with its own build, server and container. The shell finds the other two at run time through Module Federation. Stop one and the rest keeps working. Each also runs alone at its own address. |
| [`packages/shared/src/contract.ts`](packages/shared/src/contract.ts) | All that the shell and the two apps agree on. |
| [`supabase/migrations`](supabase/migrations) | OMOP tables, cohorts built from SQL definitions, row-level security. |
| [`services/kernel`](services/kernel), [`services/api/src/kernel.ts`](services/api/src/kernel.ts) | SQL runs in a Jupyter kernel and rows stream back as they are read. Stop cancels the statement in Postgres. |
| [`services/api/src/ask.ts`](services/api/src/ask.ts) | Claude turns a question into SQL plus an explanation. |

### Why a query cannot change anything

The query box takes any SQL, so nothing depends on inspecting it. The kernel signs in with its own database role that owns nothing and can only switch to the role a signed-in user has. That role has `select` and row-level security, and no more. A run ends after 30 seconds and returns at most 1,000 rows. The kernel gateway can run any code, so it listens on this machine only, needs a token, and only the API has it.

This setup is for your own computer. The demo password is public, so do not put it on the internet as it is.

## Work on it

```bash
docker compose stop shell cohorts query api
npm run dev                    # same addresses, reloads on save
npm test                       # services and components
npm run test:e2e               # the whole app in Chrome
bash harness/validate.sh       # everything, including the Docker build
```

[`docs/dev-map.md`](docs/dev-map.md) says where things live, [`SPEC.md`](SPEC.md) what the app does, and [`RULES.md`](RULES.md) what must stay true.

## The data

`npm run setup` downloads the sample from a fixed commit and checks its SHA-256. It is not in this repository. Two things about it are worth knowing:

- 2,649 of its 5,343 observation periods belong to people who are not in the sample. They are left out.
- `observation_id` and `drug_exposure_id` contain duplicates, so they are not primary keys here.

## Licence

[Apache License 2.0](LICENSE). The Eunomia sample is by OHDSI, also under Apache 2.0.
