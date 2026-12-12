# FOOTBALL MANAGER – GAME DESIGN DOCUMENT

## CHANGELOG

- **v1.4** – Takım gücü şimdilik yalnızca kart OVR (rating) değerine dayanıyor. Altı outfield özelliği (PAC, SHO, PAS, DRI, DEF, PHY) ve kaleci özellikleri (DIV, HAN, KIC, REF, SPD, POS) bu aşamada hesaplamalara dahil edilmiyor, ileri bir sürüme ertelendi. Chemistry kuralları (ülke, kulüp, lig, pozisyon uygunluğu, menajer katkısı) değişmedi.
- **v1.3** – Teknoloji yığını kararlaştırıldı: Next.js + TypeScript + PostgreSQL + Prisma, ücretsiz hosting ile başlangıç. Ayrıntılar ARCHITECTURE.md içinde. Oyun kuralları değişmedi.
- **v1.2** – Kadın futbolcu eklenmesi geri alındı. Oyun yalnızca erkek futbolcularla devam ediyor (v1.0 kuralı geçerli).
- **v1.1** – Kart havuzuna kadın futbolcular eklenmesi önerildi, ardından v1.2'de geri alındı.
- **v1.0** – İlk sürüm.

## 1. PROJECT OVERVIEW

A private multiplayer browser-based football card collection and management game for a group of friends.

Players collect footballer cards, build squads, manage their teams, compete against friends, earn coins and participate in an in-game economy.

The game is inspired by EA Sports FC Ultimate Team and an older Discord football card game.

The project should be developed in phases. Do not attempt to build every feature at once.

## 2. PLAYER CARDS

### Card database

- Cards are based on EA Sports FC 27 Ultimate Team.
- Only male football players are included.
- Standard and special cards are included.
- Card categories include Bronze, Silver, Gold, TOTW, TOTY, TOTS, Icons, Heroes and other special editions.
- Different versions of the same footballer count as separate cards.
- New cards should be addable as FC 27 content is released.
- Custom cards may be introduced in the future.

### Card probabilities

Every individual card has exactly the same probability of being obtained.

For example, if the card database contains 5,000 cards, each card has a probability of 1/5,000 per draw.

Do not apply rating-based probability weighting.

Do not make high-rated cards more likely or less likely individually.

The probability is calculated across the entire eligible card pool.

## 3. CARD ACQUISITION

Planned acquisition methods:

- Hourly free card claim.
- Pack system.
- Daily rewards.
- Tasks and missions.
- Match victory rewards.
- Future events and special rewards.

The old game had a 12-hour voting mechanic that rewarded a five-card pack. This mechanic can be redesigned, but its final implementation is not yet decided.

## 4. SQUAD BUILDING

### Squad structure

- 11 starting players.
- Exactly 5 substitute players.
- Multiple formations such as 4-3-3, 4-4-2 and 4-2-3-1.
- Players should be assigned to suitable positions.

### Bench rules

- Substitute players do not contribute to starting team strength.
- When a substitute enters the match, their attributes and chemistry are included in the calculations.
- Injured or unavailable players cannot be selected.

### Chemistry

Use FIFA 22 chemistry as the reference system.

Chemistry factors:

- Nationality
- Club
- League
- Position suitability
- Potential manager contribution

Chemistry should affect player performance during matches.

Important:
- Never modify the original card attributes because of chemistry.
- Chemistry affects effective match performance only.
- Players in their correct positions should receive full position suitability.
- Learned secondary positions should also be treated as valid positions.

The exact chemistry formula must be designed and tested before implementation.

## 5. POSITION TRAINING

Players can permanently learn additional positions in exchange for coins.

Rules:

- Training happens instantly.
- Training is permanent.
- Not every player can learn every position.
- Position compatibility must be respected.
- A player should not be able to learn completely unrelated positions.
- Example: LW to LM may be allowed.
- Example: LW to RW may be allowed with suitable compatibility.
- Example: LW to CB should not be allowed.

Once a player learns a position, playing in that position should not cause a position-related chemistry penalty.

The compatibility table and prices are still to be determined.

## 6. TEAM STRENGTH

### Main team strength

For now, the base team strength is calculated from the OVR (overall rating) of the 11 starting players only.

Rules:

- Only the card OVR is used. The six outfield attributes (PAC, SHO, PAS, DRI, DEF, PHY) and the goalkeeper attributes (DIV, HAN, KIC, REF, SPD, POS) are NOT used in any calculation at this stage.
- Attribute data may still be stored as optional fields (can be empty) so they can be used in a later version. This is a deferred feature, not a removed one.
- Bench players do not contribute to starting team strength.
- Original card OVR is never modified. Chemistry affects effective match performance only (see section 4).
- The exact way OVR and chemistry combine into team strength is not finalized.

### Functional ratings

The match engine should calculate four separate functional ratings:

1. Attack
2. Midfield
3. Defense
4. Goalkeeper

These ratings should be calculated from player OVR, positions and chemistry. Detailed attributes are not used for now (see Main team strength).

The exact formulas are not finalized. Do not invent arbitrary formulas without testing.

## 7. MATCH SIMULATION

### General concept

Matches are automated simulations.

The target match duration is approximately 2–3 minutes in real time, representing a complete 90-minute football match.

The match should feel like a live football broadcast.

### Match engine principles

- A stronger team should generally have a higher probability of winning.
- A weaker team must still be able to win.
- Team strength must not directly determine the final score.
- Randomness must influence individual match events.
- Results should be consistent with the quality of the players and teams.
- Simulations must be reproducible for debugging when needed.

An Elo-like strength difference or another tested probability model may be used to determine relative team advantage.

### Match phases

Attacks should have meaningful stages:

1. Midfield progression.
2. Attacking player receives the ball.
3. Defensive players attempt to stop the attack.
4. A shooting opportunity may occur.
5. The goalkeeper attempts a save.
6. The event is recorded.

### Match events

The engine should support:

- Goals
- Assists
- Shots
- Shots on target
- Goalkeeper saves
- Posts
- Corners
- Fouls
- Yellow cards
- Red cards
- Penalties
- Offsides
- Injuries
- Substitutions
- Half-time
- Full-time

### Match statistics

Record:

- Possession
- Shots
- Shots on target
- Goals
- Assists
- Saves
- Corners
- Fouls
- Cards

### Match engine balance

- Strong midfield should improve possession and chance creation.
- Strong attack should improve finishing and attacking danger.
- Strong defense should reduce opponent opportunities and shot quality.
- Strong goalkeepers should improve save probability.
- A team with high attack but weak defense should be capable of scoring and conceding frequently.

The match engine must be tested through many simulated matches to identify unrealistic results.

## 8. INJURIES AND SUBSTITUTIONS

- Injuries should occur with a low probability.
- An injured player may need to be substituted.
- Injury duration should be measured in matches.
- The player cannot be selected while unavailable.
- The five available substitutes can replace injured players.
- Substitutions must update match calculations.

Exact injury probabilities and recovery durations are not finalized.

## 9. ECONOMY

The game uses an in-game currency called coins.

Planned coin sources:

- Match victories.
- Daily tasks.
- Rewards.
- Other future activities.

Planned coin uses:

- Buying packs.
- Buying cards.
- Position training.
- Other future features.

Players should be able to:

- Sell cards.
- Buy cards from other players.
- Transfer cards through a controlled market.

The economy must be server-validated to prevent duplication, unauthorized transfers and coin manipulation.

Exact prices and reward amounts are not finalized.

## 10. BETTING SYSTEM

Betting uses in-game coins only.

No real-money gambling.

Maximum bet: 50,000 coins.

A player cannot bet more than their current balance.

Bets become locked when the match starts.

All bets are settled according to the actual simulated match result.

Planned markets:

- Full-time result (1-X-2)
- First-half result
- Over/under goals
- Both teams to score
- First-half goal yes/no
- First team to score
- Correct score
- Team total goals
- Other reasonable match-event markets

Odds must be calculated from match engine probabilities and team strengths.

Do not use arbitrary odds.

Match results and betting settlements must be calculated server-side.

Players may bet on their friends' matches. League betting may be considered in a later phase.

## 11. LEAGUES

League functionality is postponed until the final development phase.

Planned features:

- Create leagues.
- Invite friends.
- Private or public leagues.
- League fixtures.
- League tables.
- Seasons.
- Championship rewards.

Points:

- Win: 3
- Draw: 1
- Loss: 0

Champions receive coin and/or pack rewards. Additional rewards for second and third place may be considered.

Do not implement leagues during the initial development phases.

## 12. DEVELOPMENT PHASES

Follow this order:

### Phase 1 – Foundation
- Project setup.
- Database.
- User registration and login.
- User profiles.
- Basic navigation and website structure.

### Phase 2 – Cards and inventory
- Footballer card database.
- Card display.
- Card collection and inventory.
- Hourly claim.
- Pack system.
- Daily rewards.

### Phase 3 – Squad builder
- 11 starters.
- Exactly 5 substitutes.
- Formations.
- Position compatibility.
- Chemistry.
- Position training.
- Team strength calculations.

### Phase 4 – Match engine
- Match simulation.
- Live match interface.
- Match commentary.
- Events and statistics.
- Injuries and substitutions.
- Match result storage.

### Phase 5 – Economy and betting
- Coins.
- Match rewards.
- Transfer market.
- Friend matches.
- Betting markets.
- Odds and settlement.

### Phase 6 – Leagues and polish
- League creation.
- Invitations.
- Fixtures and tables.
- Rewards.
- Final balancing and bug fixing.

## 13. IMPORTANT DEVELOPMENT RULES

- Do not implement all phases at once.
- Complete and test each phase before moving on.
- Do not rewrite working systems without a good reason.
- Keep the code modular.
- Keep game mechanics separate from the user interface.
- Validate important operations on the server.
- Protect user accounts and game data.
- Do not trust client-side match results or currency values.
- Keep a record of completed features.
- Update project documentation when a design decision changes.
- Ask for approval before changing established game rules.

## 14. UNDECIDED ITEMS

(Technology stack is decided: see ARCHITECTURE.md.)

The following details are intentionally not finalized:

- Exact pack prices and rewards.
- Exact chemistry formula.
- Position training prices and compatibility table.
- Match engine formulas and event probabilities.
- Injury probabilities and recovery durations.
- Betting odds formula.
- How OVR, position and chemistry combine into the four functional ratings (Attack, Midfield, Defense, Goalkeeper).
- When and how the six outfield attributes and goalkeeper attributes will be introduced (deferred).

Do not silently decide these details. Propose options and request approval before implementing them.
