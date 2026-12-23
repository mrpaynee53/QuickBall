# QUICKBALL – ARCHITECTURE

Status: approved stack. Phase 1 code written, awaiting first run and test (see PROGRESS.md).
Game rules live in GAME_DESIGN.md (source of truth). This file covers technical structure only.

## 1. Stack (approved)

- Next.js (App Router) + TypeScript
- PostgreSQL + Prisma
- Free hosting at start: Vercel Hobby (app) + a free managed Postgres (Neon proposed, Frankfurt region)
- No extra dependencies unless a phase needs them.

## 2. Style: modular monolith

One deployable app, strict internal module boundaries, so parts can be split out later without rewrites.

```
prisma/                  schema + migrations
src/
  app/                   Next.js routes and pages (UI only, thin)
    api/                 route handlers: validate input, call a module, return result
  server/
    modules/
      auth/  users/  cards/  inventory/  packs/  squads/
      chemistry/  economy/  market/  betting/  leagues/
      matches/           persistence + orchestration of matches
    jobs/                scheduled task handlers (called from protected endpoints)
    db/                  Prisma client, transaction helpers
  engine/
    match/               PURE match engine (see 4)
  lib/                   shared helpers (seeded RNG, validation, config)
tests/                   unit tests (engine, chemistry, economy)
```

Rules:
- UI never contains game logic. Route handlers never contain business logic.
- Each module exposes a small service API; modules do not read each other's tables directly.
- All validation, coin changes, card transfers, match results and bet settlement run on the server.

## 3. Security and economy integrity

- Coins use an append-only ledger (CoinTransaction); balance changes happen only inside database transactions with row locking.
- Card ownership: `Card` is the shared catalogue. Every owned copy is one `UserCard` row with exactly one owner.
  A player may own several copies of the same card, and many players may own the same card.
  What must never happen: one copy having two owners, or a transfer duplicating a copy.
  So market and pack operations move or create `UserCard` rows inside one transaction, and never copy one.
- Market purchases, pack opening and bet placement use idempotency keys and run in one transaction.
- Bets lock when the match starts. Settlement runs in the same transaction as result storage.
- Passwords hashed (argon2 or bcrypt), httpOnly session cookies, input validation on every endpoint, rate limiting on login and claim endpoints.

## 4. Match engine (extractable)

- `src/engine/match` is pure TypeScript: input (two lineups with effective ratings, seed) -> output (ordered event log + stats + result).
- It must not import Next.js, Prisma or anything from `server/`. Enforced with an ESLint import restriction.
- Seeded RNG, so a match is reproducible for debugging (GAME_DESIGN.md section 7).
- Flow: server simulates the whole match instantly, stores seed + event log + result. The client replays the log over 1 minute 58 seconds as a live broadcast with a 2D pitch view. The client never decides anything.
- Moving it to a separate service later means wrapping this folder in its own process; callers use a `MatchSimulator` interface, so only the adapter changes.
- Formulas stay undecided until approved (GAME_DESIGN.md section 14).

## 5. Scheduled work

- Hourly claim, pack cooldowns and daily rewards are computed from timestamps when the user acts. No cron needed.
- Remaining jobs (league fixtures, season end, cleanup) are handlers in `server/jobs`, triggered by protected endpoints. Vercel Hobby cron is limited to once per day, so a free external scheduler (e.g. GitHub Actions or cron-job.org) can call them more often.
- Jobs must be idempotent.

## 6. Free-tier limits to remember

- Neon free database sleeps when idle; first request after a pause is slower.
- Vercel functions have execution time limits; a full simulation takes milliseconds, so this is fine, but long loops must be avoided.
- Vercel Hobby is for non-commercial use; fine for a private friends game.

## 7. Testing

- Unit tests for engine, chemistry, economy and betting settlement (run thousands of seeded matches to check balance).
- Each phase is tested before the next starts; changed files and remaining issues are reported per phase.

## 8. Phase 1 implementation notes

- Passwords: bcryptjs (pure JavaScript, no native build on Vercel), 12 rounds, input limited to 72 bytes.
- Sessions: database-backed. Cookie holds a random token; the database stores only its SHA-256 hash.
- Rate limiting: fixed-window counters in the `RateLimit` table (works across serverless instances).
- CSRF: Origin header must match Host on every mutating request, plus SameSite=Lax cookies.
- Tests: Node's built-in test runner (`node --test`), TypeScript run via Node type stripping. No test dependency.
