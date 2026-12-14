# PROGRESS

## Phase 1 – Foundation: COMPLETE (verified on production)

Deployed: GitHub (private repo) -> Vercel Hobby -> Neon Postgres (Frankfurt). Tables are created at build time with `prisma db push`.

Verified manually by the owner on the live site:
- Registration, logout, login; wrong password rejected; duplicate username rejected
- Invite code required when `REGISTRATION_INVITE_CODE` is set
- Profile: display name can be changed
- Navigation: six pages open, active page highlighted
- Mobile layout: bottom navigation, no horizontal scroll
- Logged-out access to app pages redirects to login

Also verified by automated tests (node:test, 12 passing): validation rules, session token generation/hashing, origin check.

Implemented: bcrypt password hashing (max 72 bytes), database-backed sessions (token hash only), rate limiting on login/register, Origin-header CSRF check, optional invite code, profile page, app shell, design tokens from UI_DESIGN.md.

Decisions taken in Phase 1 (change on request):
- Username + password only; no email is stored, so no password reset
- Optional registration invite code (environment variable)
- No coin display yet (coins belong to a later phase)
- Bulk Claim not built (mechanic undecided in GAME_DESIGN.md)

Open items / not done:
- Password change; ESLint config; engine import restriction (Phase 4)
- Schema is managed with `prisma db push`; switch to migrations once real data matters (from Phase 2)
- Neon's managed Better Auth was NOT enabled; the app uses its own auth

## Phase 2 – Cards and inventory: IN PROGRESS

Step 1 done: card CSV parser for the five original files (`src/server/modules/cards/csv-import.ts`, 17 tests). It is no longer used for the import (replaced by `cards-csv.ts`); removal needs owner approval.

Step 2 done (a): schema and card import. Verified on production.
- `Card` table (+ `CardCategory` enum); optional `imageUrl` for custom card images (never overwritten by the import).
- Parser/validator for the combined file: `src/server/modules/cards/cards-csv.ts`. Import script: `scripts/import-cards.ts`, run from GitHub Actions ("Import cards", manual; check mode by default, `--write` to write). Safe to re-run.
- Card file: `data/quickball_cards_100pct.csv`. Imported into Neon: 19,748 cards, 0 errors (Gold 1,974, Silver 9,339, Bronze 7,661, Icon 174, TOTW 478, UCL 30, Thunderstruck 92).
- Compared to the old count (19,772): 23 Thunderstruck and 1 Silver card are missing from the file; the owner said they are unimportant.
- Country and club are in the file; league is a placeholder on 11,043 cards and was stored as empty. 84 cards have hidden "+N" positions.
- `PlayerCard` component and adapter (`src/components/cards/`), used by the Collection page.

Decision (v1.6, approved by the owner): Special Pack price lowered 168,000 -> 155,000 coins (pool is now 600 cards, average loss was 26.1%, now about 20%). Gold Pack 27,000 and Icons Pack 550,000 unchanged.

Decision (v1.7, approved by the owner): Hourly and Bulk Claim draw from ALL cards (19,748), equal probability per card. Pack pools and prices unchanged. Effect: about 3.4x more free coin per day if every claim card is sold (see the v1.7 changelog entry).

Step (b), owned cards and Collection: code is in the repo, NOT yet verified against the database or in a browser.
- `UserCard` table: one row per owned copy, required `ownerId`, so a copy has exactly one owner. A player may own the same card several times and many players may own the same card (no unique key on the card). Only server code creates rows.
- Collection page: 24 cards per page (server-side pagination), name search, filters for card type, position, country, club and OVR range, rendered with `PlayerCard`. Several copies of one card show as one card with a "x2" badge. Filters live in the URL.
- Code: `src/server/modules/inventory/` (pure `collection-query.ts` + `service.ts`), `Select` and `Pagination` components.
- TEMPORARY test tool (owner-approved): `POST /api/dev/grant-cards` and a "Test kartı ekle" panel on the Collection page. Gives the owner 1-24 random cards from the claim (all cards, v1.7), Gold, Special or Icon pool. Works only for usernames listed in the `DEV_GRANT_USERNAME` environment variable (404 for everyone else; nothing is hard-coded in the public repo). Remove it in steps (c)/(d).
- Verified: `npm test` (64 tests pass). Not verified: `prisma generate/validate`, typecheck, the database queries, the page in a browser.

Card images (code written, not run against a database): one image per player in `public/cards/players/<slug>.webp` (slug = norm_name, e.g. kylian-mbappe). `scripts/link-card-images.ts` sets `Card.imageUrl` for cards with OVR >= 85 (adjustable); every other card keeps the silhouette. No images are in the repo yet. A "Link card images" GitHub workflow is mentioned in earlier notes but does not exist in the repo.

Documentation note: the repo copies of GAME_DESIGN.md and PROGRESS.md were older than the project's (no v1.5/v1.6 content) and were replaced with the current versions.

Next, in this order:
- (c) Coin ledger, starting balance, pack purchase and the Packs page, selling cards at 85%. Switch from `prisma db push` to migrations first (before real player data exists).
- (d) Hourly and Bulk Claim, daily tasks (match tasks inactive until Phase 4).

Not done / open: league data quality; password change; ESLint config.
