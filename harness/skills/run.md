# run
1. `npm run setup` once, or after pulling. Safe to repeat.
2. In Docker: `docker compose up -d --build`, then open http://localhost:3000. Demo account is filled in.
3. For development: `docker compose stop shell cohorts query api`, then `npm run dev`. Same addresses, reloads on save. Only the kernel and the Supabase gateway stay in Docker.
4. Stop: `docker compose down`, then `npx supabase stop` for the database (it keeps the data). After that, start again from step 1.

A change to `.env` needs `docker compose up -d --build` to take effect.
