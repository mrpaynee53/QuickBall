# PROGRESS

## Phase 1 – Foundation (code written, NOT yet run end to end)

Done in code:
- Next.js (App Router) + TypeScript project, Prisma schema (User, Session, RateLimit)
- Registration, login, logout; passwords hashed with bcrypt (bcryptjs, 12 rounds, max 72 bytes)
- Sessions: random token in an httpOnly SameSite=Lax cookie; only its SHA-256 hash is stored; 30-day expiry
- Rate limiting on login (per IP and per username) and register (per IP), stored in the database
- CSRF protection: Origin header must match Host on every mutating request
- Optional invite code (`REGISTRATION_INVITE_CODE`) for registration
- Profile page (username, join date, editable display name)
- App shell: left sidebar (desktop), bottom navigation (mobile), top bar with profile and logout
- Design tokens from UI_DESIGN.md in one CSS file; shared Button, Field, EmptyState, Icon components
- Placeholder pages: Dashboard, Team, Market, Packs, Collection, Matches

Verified so far (node:test, 12 tests passing): validation rules, session token generation/hashing, origin check.
Not verified: everything that needs installed dependencies or a database (Next.js build, Prisma, bcrypt,
API routes, pages, CSS in a browser).

Deliberately not in Phase 1: cards, inventory, coins and coin display, claims, packs, bulk claim (undecided), leagues.
Open items: password change, account recovery (no email is stored), ESLint config, engine import restriction (Phase 4).

Deploy note: build script uses `prisma db push` so tables exist on Vercel without a local migration. Untested.

## Phase 2 – Cards and inventory (in progress)

Step (a), card data: `Card` table, `scripts/import-cards.ts`, `PlayerCard` component, card CSV (see git history).

Step (b), owned cards and Collection (code written, NOT yet run against a database):
- `UserCard` table: one row per owned copy, required `ownerId`, so a copy has exactly one owner. A player may own
  the same card several times (two rows) and many players may own the same card (no unique key on the card). Nothing creates rows yet (claim and packs come in steps c and d).
- Collection page: 24 cards per page (server-side pagination, never all cards in the DOM), name search,
  filters for card type, position, country, club and OVR range, rendered with `PlayerCard`. Several copies of one card show as a single card with an "x2" badge. Filters live in the URL.
- Code: `src/server/modules/inventory/` (pure `collection-query.ts` + `service.ts`), `Select` and `Pagination` components.

Verified: `npm test` (55 tests pass, 7 of them new for the filter parsing).
Not verified: `prisma generate/validate`, typecheck, the database queries, the page in a browser.
Still open for step (b): temporary way to see real cards before claim/packs exist.
