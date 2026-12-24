# T-003 — Envoy as the local Supabase gateway

**Request (2026-12-24, verbatim):** "change local to run on envoy too"

**Track:** full (new service), run in the main session under the owner's standing request for no sub-agents (see T-001).
**Mockup:** none. No screen changes.

## Design
- Envoy takes Kong's place on port 54321, as a service in `docker-compose.yml`. The Supabase CLI keeps running Postgres, Auth and PostgREST, so migrations, type generation and CI stay as they were.
- Only `/auth/v1/` and `/rest/v1/` are routed for the app, and `/rest-admin/v1/` for the CLI's own readiness check.
- A publishable key sent as a token is removed, so the request runs as `anon`. The demo account is created with the service-role token, so the gateway needs no secrets.
- Not chosen: copying Supabase's self-hosted Compose stack from the server. It would replace the CLI, the migrations flow and the database for a local demo.

## Acceptance
- No Kong container runs after `npm run setup`, and a machine that still has one is switched without losing data.
- Signed-out requests read nothing. All service, component and browser tests pass through Envoy.
- Stopping everything and running `npm run setup` again works.

## Routing log
- 2026-12-24 built in the main session. Full gate PASS: 77 unit and service tests, 23 browser tests. Stop and setup cycle checked, data kept.
