# build
- `npm run build` builds the three apps side by side into `apps/*/dist`.
- `npm run build:cohorts` (or `:query`, `:shell`) builds one. That is the point of the split.
- `docker compose build` builds the images. `docker compose up -d --build kernel` after changing `services/kernel`.
- After a migration: `npx supabase migration up`, then `npm run types`.
