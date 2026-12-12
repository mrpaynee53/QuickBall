# QUICKBALL

Phase 1 (foundation): project setup, database schema, registration/login, profile, navigation shell.
Rules: GAME_DESIGN.md. Technical structure: ARCHITECTURE.md. Visuals: UI_DESIGN.md.

## First run

1. `cp .env.example .env` and fill in `DATABASE_URL` / `DIRECT_URL` (Neon, or any PostgreSQL).
   Optional: set `REGISTRATION_INVITE_CODE` so only friends with the code can register.
2. `npm install`
3. `npm run db:migrate -- --name init`   (creates the tables)
4. `npm run dev`  then open http://localhost:3000
5. `npm test` (unit tests) and `npm run typecheck`

On Vercel: set the same environment variables, build command `npm run build`,
and run `npm run db:deploy` against the production database once.

## Deploy (GitHub + Vercel + Neon)

1. Push this project to a private GitHub repo (never commit `.env` or `node_modules`).
2. In Vercel, import the repo and set `DATABASE_URL`, `DIRECT_URL` (and optionally `REGISTRATION_INVITE_CODE`).
3. Deploy. The build runs `prisma db push`, which creates/updates the tables from `prisma/schema.prisma`.
   It refuses destructive changes (no `--accept-data-loss`). Switch to `prisma migrate deploy` once the schema
   starts holding data that matters (Phase 2 onwards).
