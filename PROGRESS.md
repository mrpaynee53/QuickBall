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

## Phase 2 – Cards and inventory: COMPLETE (owner checked on the live site)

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

Migrations (done, verified on production): the baseline migration `0_init` was created and marked as applied with the "Baseline migration" GitHub workflow; the build now runs `prisma migrate deploy` instead of `prisma db push`. From now on every schema change is a migration file under `prisma/migrations`.

Step (c), coins, packs and selling: code written. Owner decisions (this session): every account gets 100,000 coins, including the accounts that already existed (migration `1_coins_packs`); buying a pack opens it at once, the card appears on screen with "Tut" (keep) and "Sat" (sell, pays 85%).
- Schema (migration `1_coins_packs`): `User.coins`, append-only `CoinTransaction` ledger, `PackOpening` (one bought pack and its card). Existing users are given 100,000 coins and a ledger row inside the migration.
- `src/server/modules/economy/`: pure `economy-logic.ts` (starting balance, OVR value table, 85% sell value) and `service.ts` (row lock, guarded coin change + ledger row in one transaction).
- `src/server/modules/packs/`: pure `pack-logic.ts` (three packs, prices 27,000 / 155,000 / 550,000, pools) and `service.ts` (`buyPack`, `resolveOpening`).
- Flow decided by the developer (not in GAME_DESIGN.md, change on request): a card from a pack is NOT in the collection until the player chooses Keep or Sell; it waits as a PENDING opening and is shown again after a page reload. A player can have only one PENDING opening, so a new pack cannot be bought before the choice. A repeated click (same idempotency key) never buys twice.
- Selling from Collection: "Sat" button under every card sells ONE copy after a confirm step (`inventory/sell-service.ts`). A card with an OVR outside 1-95 has no defined value and cannot be sold (the design table stops at 95).
- API: `POST /api/packs/buy`, `POST /api/packs/resolve`, `POST /api/collection/sell` (origin check, login required, per-user rate limit).
- UI: coin balance in the top bar, Packs page (three packs, confirm step, result with Keep/Sell, simple reveal animation), Sell button on the Collection. The full pack-opening animation from UI_DESIGN.md is not built yet.
- Verified: `npm test` (75 tests pass, including a check that the average loss of every pack is still 19-22% with the real card file), `tsc --noEmit` (0 errors, Prisma client generated), the migration SQL on a real PostgreSQL 16 (backfill of existing users), and 15 database scenarios against a real PostgreSQL (registration, buying, same-key repeat, pending block, not enough coins, Special/Icons pools, Keep, Sell, repeat Keep/Sell, other player's opening, parallel purchases and sells, ledger). The database scenarios ran in a temporary copy with the `pg` driver adapter, not with the production Prisma engine.
- NOT verified: the pages in a browser and on production (Vercel + Neon).
- Known small gap: an account created on the OLD deployment between the migration and the new deployment going live would have 0 coins and no ledger row. Check the user list once after deploying.
- The temporary test tool ("Test kartı ekle") stays until step (d).

Step (c) checked by the owner on the live site: pack buying, Keep/Sell, coin balance and selling work.

Step (d), Hourly and Bulk Claim and daily tasks: done, owner confirmed everything works on the live site.
- Migration `2_claims`: `ClaimEvent` table (append-only: userId, kind HOURLY/BULK, cardCount, createdAt). The cooldown is read from the newest row of a kind, so no extra columns on `User`.
- Rules (owner approved): cooldown counts from the last claim of that kind; Hourly 60 minutes / 1 card, Bulk 12 hours / 5 cards; pool = all cards with equal probability (v1.7); the same card may repeat inside one Bulk Claim.
- Flow (owner approved): a claimed card is written to the collection at claim time; "Tut" only closes the choice on screen, "Sat" sells that card with the normal sell service (oldest copy of that card, same value). NOTE: pack cards work differently (PENDING until Keep/Sell). The two flows are different on purpose for now; revisit only on request.
- Code: `src/server/modules/claims/` (pure `claim-rules.ts`, `service.ts`), `POST /api/claims/claim` (origin check, login, per-user rate limit), `ClaimPanel` on the Dashboard with countdown, 8 tests.
- Daily tasks: nothing is stored; progress is counted from today's records (Turkey day = UTC+3, resets at 00:00). Bulk Claim = BULK rows today, 3 Hourly = HOURLY rows today, "sell a card" = any `CARD_SALE` ledger row today (owner approved: Collection, bulk sale, claim card and pack card sales all count). Match tasks are inactive ("Yakında"). `src/server/modules/tasks/`, `DailyTasks` component, 8 tests.
- The Gold Pack reward for finishing all five tasks is NOT given (locked until match tasks exist, per GAME_DESIGN.md). It also needs an "unopened pack" inventory and an "open" flow, which do not exist yet (owner agreed to decide this near Phase 4).
- The temporary "Test kartı ekle" tool stays for now (owner decision).
- Verified: `npm test` (96 tests), owner check on the live site. Not verified by the developer: typecheck and database queries in this environment (the Prisma engine could not be downloaded).

Next: Phase 3 (squad builder). Open design questions are listed in the chat and must be decided first.

Not done / open: league data quality; password change; ESLint config; full pack-opening animation; coin card on the Dashboard; unopened pack inventory (needed for the daily-task reward).

## 2D match view (v1.12)

`pitch-logic.ts` (pure), `MatchPitch.tsx`, `match-pitch.css`; replay length 118 s with goal and half-time pauses; passing build-ups, pressing, kickoff after goals, corner and free-kick scenes with more time for shot minutes. Engine unchanged. NOT yet checked in a browser or on production.

## Maç ekranı düzeltmeleri (sahibinin isteği)

- Maç santrayla başlıyor: oyuncular dizili bekler, düdük çalar, santra pası yapılır.
- Direk (`post.mp3`) ve oyuncu değişikliği alkışı (`applause.mp3`) gerçek kayıtlardan eklendi (kaynaklar: `public/sounds/CREDITS.md`). Eski `sub.mp3` silindi.
- Maç sonunda oyuncular durup soyunma odasına yürür; boş saha "Devam"a basılana kadar kalır. Biten bir maçı sonradan açınca veya "Sonucu göster" deyince sonuç doğrudan gelir.
- Yalnızca görüntü ve ses değişti; maç motoru, sonuçlar ve süre (1 dk 58 sn) aynı.

## Yeni görünüm

- Ana sayfa ve takım sayfası sahibinin gönderdiği düzene göre yeniden yapıldı; diğer sayfalar aynı tarzı `src/app/theme.css` ile alıyor. Oyun mantığı değişmedi.

## Match pacing (v1.14)
Replay 3:00, smooth match clock, longer kickoff / goal / half-time, second half restarts with a centre pass, fouls and offsides no longer cut the scene. npm test passes (224). NOT checked in a browser.

## Side tabs and calmer foul
Chat and feedback open from side tabs on every app page; feedback tile removed from the Dashboard (/feedback page kept). Foul animation toned down. NOT checked in a browser.

## v1.15
Skip vote, rematch, kit colours (migration 14_skip_kits), live coin balance, bet result on the match screen, newest 6 bets on the Dashboard. npm test passes; database code and screens NOT verified here.

## Sahibinin istekleri (2026-12-26)
Ödül penceresinde paket resmi, maç ekranında sarı kart işareti, sonuç ekranında günlük ödüllü maç sayacı; koleksiyon, takım kart seçici ve otomatik yedek yükseltilmiş OVR ile sıralanıyor. Tarayıcıda ve gerçek veritabanında denenmedi.

## FUT Draft (GAME_DESIGN.md section 17)
Code, migration 17_fut_draft and tests written. 40 full runs passed against a scratch PostgreSQL 16 (driver adapter engine, not the production engine). Screens NOT verified in a browser.

## Draft board (2026-12-26)
Pitch board, free pick order, preview, swap, reveal animation and sound; bots recalibrated to 97/99/101/103. Migration 18_draft_board. DB flow run on scratch PostgreSQL; screens NOT seen in a browser.

## Maç modu seçimi ve Draft rezervleri (2026-12-27, v1.17)
/matches iki büyük mod kartı (çizimler public/images/mode-*.svg); level yolu /matches/career. Draft: 21 yer (11 + 5 yedek + 5 rezerv), kadro tamamlanınca en iyi 5 otomatik yedeğe. Takım sayfasının saha ve kartları draftta (MatchTurf ortak). Migration yok. npm test 239 geçti; ekranlar sahte veriyle kontrol edildi; gerçek veritabanıyla denenmedi, typecheck Prisma istemcisi üretilemediği için tamamlanmadı. Bot güçleri yeniden ayarlanmadı.

## Draft ekranı
Takım ekranıyla aynı düzen (Draft Takımı rozeti, yan panel, seçili oyuncu, yedek şeridi), sürükle-bırak, kartlar rastgele sırada soldan sağa tek tek açılır; yüksek ratingde yalnızca ses farklı. Yalnızca görünüm; kurallar ve sunucu değişmedi.
