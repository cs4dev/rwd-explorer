# test
- `npm test` runs service tests (real database and kernel) and component tests (fake network). Needs `npm run setup` and `docker compose up -d kernel envoy`. Missing parts fail, never skip.
- One group: `npx vitest run --project ui` or `--project services`. One file: `npx vitest run apps/query`.
- `npm run test:e2e` drives Chrome through the whole app on ports 3000 to 3003. It uses what is running there, or serves the local builds.
- No test calls the real Claude API. The API tests use a fake server that speaks the same protocol.
