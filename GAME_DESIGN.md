# FOOTBALL MANAGER – GAME DESIGN DOCUMENT

## CHANGELOG

- **v1.17** – FUT Draft kadrosuna 5 rezerv yeri eklendi (11 ilk, 5 yedek, 5 rezerv). Kadro tamamlanınca en yüksek ratingli 5 yedek oyuncu yedeğe, kalanlar rezerve geçer; rezervlerin maça etkisi yoktur. Maçlar sayfası iki mod seçimi (Level Yolu, FUT Draft) ile açılır. (sahibinin kararı)

- **v1.17** – Maç ekranlarında anlatım solda, sohbet sağda ve kendiliğinden açık (geniş ekran; diğer sayfalarda sohbet eskisi gibi yan sekmeden açılır). v1.16’daki "sohbet solda" kuralının yerine geçer. (sahibinin kararı)
- **v1.16** – 3 dakikalık maç korunarak santra, gol sevinci, devre arası ve paslar eski hızına döndürüldü. Arkadaş maçında kaybedilen maç günlük 5 ödüllü maç hakkından düşmez; yalnızca galibiyet ve beraberlik düşer. Online maçta sohbet solda hep açık. (sahibinin kararı)
- **v1.15** – Arkadaş maçında iki oyuncu da onaylarsa sonuç hemen görülür; maç bitince rövanş daveti atılabilir; her kulüp iç saha ve deplasman forma rengi seçer (yalnızca görünüm). (sahibinin kararı)
- **v1.14** – Maç izleme süresi 3 dakikaya çıkarıldı (sahibinin kararı). Santra, gol sonrası ve devre arası uzatıldı, maç saati akıcı ilerliyor; faul ve ofsayt sahneyi kesmiyor (yalnızca kırmızı kart canlandırılır). Maç motoru ve sonuçlar değişmedi.
- **v1.13** – Yedek bonusu ve skora göre otomatik oyuncu değişikliği (sahibinin kararı, bölüm 6 ve 8). Değişiklik takım gücünü düşürmez.
- **v1.12** – Maç izleme süresi 1 dakikadan 1 dakika 58 saniyeye çıkarıldı ve maç ekranına kuş bakışı 2D saha eklendi (sahibinin kararı). Saha yalnızca kayıtlı olayları canlandırır; maç motoru ve sonuçlar değişmedi.
- **v1.12** – Arkadaş maçı sayısı sınırsız (sahibinin kararı). Galibiyet ödülü, beraberlik parası ve gol primi yalnızca oyuncunun o günkü (Türkiye saati) ilk 5 arkadaş maçında verilir.
- **v1.11** – 50 levellik bot kampanyası eklendi (bölüm 15). Kampanya maçları günlük maç görevlerine ve kart maç kayıtlarına sayılır. Arkadaş maçı kuralları değişmedi.
- **v1.10** – Günlük görev ödülü teslim şekli kararlaştırıldı: beş görev bitince Dashboard'da "Ödülü al" tuşu çıkar; tuş günde bir kez (Türkiye günü) 1 açılmamış Gold Pack verir. Görevleri sunucu tekrar sayar.
- **v1.9** – Maç ödülleri ve maç görevleri kararlaştırıldı (sahibinin kararı; ayrıntılar bölüm 3 ve 7). Arkadaş maçında her galibiyet bir ödül verir; ödül şu tablodan çekilir: %55 10.000 coin, %30 Gold Pack, %10 Special Pack, %5 Icons Pack. Beraberlikte iki oyuncuya da 5.000 coin verilir, kaybedene bir şey verilmez. Test botuyla oynanan maçlarda ödül yoktur. Kazanılan paketler "açılmamış paket" envanterine girer ve Paketler sayfasından açılır (açılan kart normal paket gibi Tut/Sat kararı bekler). "Bir maç oyna" ve "Bir maç kazan" günlük görevleri artık aktif; biten her maç (arkadaş maçı ve sahibin test botu maçı) sayılır. Beş görev ödülü olan 1 Gold Pack'in teslim şekli ve ödül farm koruması henüz kararlaştırılmadı. Bilinen etki: bir galibiyetin beklenen değeri, kartlar satılırsa yaklaşık 46.000 coindir (0,55×10.000 + 0,30×21.225 + 0,10×124.077 + 0,05×436.109); bu yüzden farm koruması acil bir karardır.
- **v1.8** – Arkadaşlar, arkadaş maçları, kartlar ve pozisyon eğitimi kararlaştırıldı (sahibinin kararı; ayrıntılar bölüm 5 ve 7). Oyuncular kullanıcı adıyla arama yapıp arkadaşlık isteği gönderir, karşı taraf kabul edince arkadaş olunur. Arkadaşa 10 dakika geçerli maç daveti atılır; iki tarafın da 11 oyunculu kadrosu olmalıdır. Maç sunucuda anında oynanır, istemci kayıtlı olay günlüğünü canlı yayın gibi gösterir. Maç ödülleri (galibiyette 10.000 coin ve düşük ihtimalle paket) ve ödül farm koruması henüz kararlaştırılmadı, bu yüzden şimdilik ödül yok. Maç motoruna kartlar eklendi: her faulden sonra %0,5 doğrudan kırmızı, aksi halde %15 sarı kart; aynı oyuncuya ikinci sarı kırmızıya döner; kırmızı gören oyuncu çıkar ve takım eksik devam eder; sonraki maçlara ceza yok. Pozisyon eğitimi: her yeni pozisyon 10.000 coin, kalıcı, kartın başlangıçtaki pozisyonlarına "yakın" olan pozisyonlardan öğrenilir. Kartların maç kaydı (maç, gol, asist, sarı ve kırmızı kart) kart başına tutulur ve koleksiyonda gösterilir. Test botu (geçici, yalnızca sahip için) eklendi.
- **v1.7** – Claim havuzu genişletildi (sahibinin kararı): Hourly Claim ve Bulk Claim artık tüm kart havuzundan (Gold, Silver, Bronze, Special ve Icon; şu an 19.748 kart) verir ve her kartın olasılığı aynıdır. Önceki kural (yalnızca Gold, Silver, Bronze) kaldırıldı. Paketlerin havuzları, fiyatları (Gold 27.000, Special 155.000, Icons 550.000) ve diğer kurallar değişmedi. Bilinen etki: claim'lerden gelen kartların ortalama satış değeri kart başına yaklaşık 3.108'den 10.599 coine çıkar; her gün 24 Hourly + 2 Bulk Claim (34 kart) kullanıp hepsini satan bir oyuncu için yaklaşık 106.000'den 360.000 coine; Icon claim'den yaklaşık 3 günde bir, Special günde yaklaşık 1 kez gelir. Paket fiyatlarının dengesi bu yüzden ayrıca gözden geçirilebilir.
- **v1.6** – Kart havuzu gerçek kart dosyasıyla (`quickball_cards_100pct.csv`) içe aktarıldı: 19.748 kart (Gold 1.974, Silver 9.339, Bronze 7.661, Icon 174, TOTW 478, UCL 30, Thunderstruck 92). Special havuz 623'ten 600 karta indi (23 Thunderstruck ve 1 Silver kart dosyada yok, sahibi önemsiz buldu), bu yüzden Special Pack ortalama kaybı %20,4'ten %26,1'e çıktı. **Special Pack fiyatı 168.000'den 155.000 coine düşürüldü** (ortalama kayıp %20 hedefine döndü). Gold Pack (27.000) ve Icons Pack (550.000) fiyatları değişmedi. Kart dosyasında ülke ve kulüp bilgisi var; lig sütunu 11.043 kartta yer tutucu ("League") olduğu için boş bırakıldı. Oyun mekanikleri değişmedi.
- **v1.5** – Kart havuzu, paketler, claim'ler, günlük görevler ve ekonomi kararlaştırıldı (ayrıntılar bölüm 2, 3, 9, 12 ve 14). Üç paket (Gold, Special, Icons) coinle satın alınır; Special Pack ikon içermez. Hourly Claim 1, Bulk Claim 5 kart verir (yalnızca Gold, Silver, Bronze havuzu). Kart değeri yalnızca OVR'ye bağlıdır, kart satışında değerin %85'i ödenir. Her yeni oyuncu 100.000 coinle başlar. Beş günlük görevin tamamı bitince 1 Gold Pack verilir. **Geliştirme fazı değişikliği:** minimal coin sistemi (bakiye, kayıt defteri, paket satın alma, kart satışı) Phase 5'ten Phase 2'ye alındı. Paket fiyatları (27.000 / 168.000 / 550.000) temizlenmiş gerçek kart havuzlarıyla ve tam OVR değer tablosuyla kontrol edildi: ortalama kayıp %20,4 ile %21,4 arasında, fiyatlar değişmedi. OVR 76-89 değerleri tabloya işlendi (76-79 öneri olarak kabul edildi). Satış bedelinde küsurat çıkarsa aşağı yuvarlanır.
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
- Different versions of the same footballer count as separate cards. Holo versions of a card are separate cards too.
- Standard card type is derived from OVR: Gold 75 and above, Silver 65-74, Bronze 64 and below.
- The current card file contains 19,748 cards: 1,974 Gold, 9,339 Silver, 7,661 Bronze, 174 Icons, 478 TOTW, 30 UCL, 92 Thunderstruck.
- Card type never changes a card's value or team strength. Only OVR does.
- New cards should be addable as FC 27 content is released.
- Custom cards may be introduced in the future.

### Card probabilities

Every individual card has exactly the same probability of being obtained from a given source (pack or claim).

Each source has its own eligible card pool (see section 3). Inside one pool, if it contains 5,000 cards, each card has a probability of 1/5,000 per draw.

Do not apply rating-based probability weighting.

Do not make high-rated cards more likely or less likely individually.

The probability is calculated across the entire eligible pool of the source being used.

### Card record (v1.8)

- For every card a player owns, the game keeps a match record: matches played, goals, assists, yellow cards and red cards.
- The record belongs to the player and the card (all copies of the card together), and is shown on the card's detail screen in the Collection.
- A match counts when the card is in the starting eleven or comes on as a substitute.
- Selling copies does not delete the record.

## 3. CARD ACQUISITION

### Claims (give cards, never packs)

- **Hourly Claim:** can be used once per hour, gives 1 random card.
- **Bulk Claim:** can be used once per 12 hours, gives 5 random cards.
- Claim pool: all cards (Gold, Silver, Bronze, Special and Icons).
- Every card in the claim pool has the same probability.
- Claimed cards can be kept in the collection or sold (see section 9).

### Packs

Only three packs exist. Each pack gives exactly 1 card.

| Pack | Pool | Price |
|---|---|---:|
| Gold Pack | Gold and Gold Rare cards (75+ OVR) | 27,000 coins |
| Special Pack | All special cards except Icons: TOTW, Thunderstruck, UCL and other special types | 155,000 coins |
| Icons Pack | All Icon cards | 550,000 coins |

Rules:

- Cards are drawn from the pack's own pool with equal probability.
- The same card can be drawn more than once.
- No guaranteed rating, no guaranteed rarity, no pity system.
- The Special Pack contains no Icons. Icons come from the Icons Pack and, like every other card, from claims.
- Packs are bought on the Packs page with coins. The server checks the balance; a purchase with insufficient coins is rejected.
- Pack prices are fixed reference prices. They must be recalculated if a pool or the card values change (see section 9).

### Weekly tasks (owner decision, 2026-12-25)

Four tasks, reset Monday 00:00 Turkey time: play 15 matches, win 8 matches, play 3 friend matches, take the daily task reward on 5 days. Finishing all four gives 1 unopened Special Pack.

### Daily tasks

There are five daily tasks:

1. Use one 12-hour Bulk Claim.
2. Use three Hourly Claims.
3. Win a match.
4. Sell a card.
5. Play a match.

- Completing all five gives 1 unopened Gold Pack. Completing some tasks gives nothing.
- Tasks reset every day at 00:00 Turkey time.
- Tasks 3 and 5 count finished matches (friend matches and the owner's test bot matches), won or lost for task 5 and won for task 3 (v1.9).
- Reward (v1.10): when all five tasks are done a "claim" button appears on the Dashboard; it gives 1 unopened Gold Pack, once per Turkey day. The server counts the tasks again before giving it.

### Free pack rewards (current rule)

- The only free pack reward is the Gold Pack for completing all five daily tasks.
- No pack for daily login, for Hourly or Bulk Claim, for winning a match or for playing a match.
- No free way to get a Special Pack or an Icons Pack for now. New rewards or events will be decided separately.

### Other planned methods

- Match rewards (v1.9): in a friend match every WIN gives one reward drawn from this table: 55% 10,000 coins, 30% Gold Pack, 10% Special Pack, 5% Icons Pack. A DRAW gives both players 5,000 coins. A loss gives nothing. No rewards in matches against the test bot. Won packs go to the unopened packs and are opened on the Packs page. An anti-farming limit is NOT decided yet (two friends can currently trade wins without limit).
- Future events and special rewards.

## 4. SQUAD BUILDING

### Squad structure

- 11 starting players.
- Exactly 5 substitute players.
- Multiple formations such as 4-3-3, 4-4-2 and 4-2-3-1.
- Players should be assigned to suitable positions.

### Bench rules

- The bench counts through the bench bonus (section 6).
- A substitute who enters the match takes over the rating of the player he replaces (section 8).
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

Decided in v1.8 (owner):

- **Price:** 10,000 coins for every learned position, whatever the card.
- **Which positions:** a card can learn the "close" positions of the positions it started with (the same neighbour table the Team screen uses for the yellow frame: LB-LWB, RB-RWB, LWB-LM, RWB-RM, LM-LW, RM-RW, CB-CDM, CDM-CM, CM-CAM, CAM-CF, CF-ST, CF-LW, CF-RW, CAM-LM, CAM-RM, CM-LM, CM-RM). Learned positions are not a new starting point, so a card cannot move far away step by step. Nobody can learn GK.
- **Scope:** a learned position belongs to the player and the card, and applies to every copy of that card. It never removes the card's original positions.
- **Where it is done:** on the card's detail screen in the Collection ("Pozisyon değiştir"). The server checks ownership, the rules and the balance; the coins and the new position are written in one transaction (ledger type POSITION_TRAINING).
- Note: LW and RW are not neighbours in this table, so LW does not learn RW. Add the pair here if that should be allowed.

## 6. TEAM STRENGTH

### Main team strength

For now, the base team strength is calculated from the OVR (overall rating) of the 11 starting players only.

Rules:

- Only the card OVR is used. The six outfield attributes (PAC, SHO, PAS, DRI, DEF, PHY) and the goalkeeper attributes (DIV, HAN, KIC, REF, SPD, POS) are NOT used in any calculation at this stage.
- Attribute data may still be stored as optional fields (can be empty) so they can be used in a later version. This is a deferred feature, not a removed one.
- Bench bonus (v1.13): (average OVR of the five bench places - 70) / 5, between 0 and +5, one decimal; an empty place counts as 0. It is added to every starter's match rating from kick-off.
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

The match duration is 3 minutes in real time (including pauses for the opening kickoff, after each goal and at half-time) (owner decision; friend matches are shown to both players at the same time), representing a complete 90-minute football match.

The match should feel like a live football broadcast.

The match screen shows a top-down 2D pitch with the players and the ball. It only illustrates the stored event log (passes between events are representative) and never affects the result. Minutes with a shot get more screen time than quiet ones.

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

### Cards (v1.8)

- After every foul: first a 0.5% chance of a direct red card; otherwise a 15% chance of a yellow card.
- A second yellow card for the same player in the same match is a red card (yellow card, then red card).
- A player who is sent off leaves the pitch and cannot be replaced; his team plays on with one man less, and the team's strength is recalculated from the players who remain.
- No suspension: a sent-off player can play the next match.
- Goalkeepers are never carded. A team is never reduced below 7 players (safety net).
- Measured with the engine at v1.8 (two equal teams, 2,000 matches): about 2.8 yellow cards and 0.3 red cards per match.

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

### Friends and friend matches (v1.8)

- Players find each other by username (at least 3 characters), send a friend request, and the other player accepts or rejects it. Either player can remove a friend later.
- A player can invite a friend to a match. The invite is valid for 10 minutes. Both players need a full starting eleven.
- When the friend accepts, the server plays the whole match at once (the pure engine, with a stored seed), saves the event log and the two line-ups, and the browser replays the log over about 2.5 minutes like a live broadcast, with sounds and a goal list under each club name.
- Match rating of a player is the card OVR only for now (chemistry is not applied until its formula is approved).
- Match rewards: see section 3, "Other planned methods" (v1.9).
- A temporary test bot (owner only) plays a match against the player's squad at once; it has no rewards either and is removed when testing ends.

## 8. INJURIES AND SUBSTITUTIONS

- Injuries should occur with a low probability.
- An injured player may need to be substituted.
- Injury duration should be measured in matches.
- The player cannot be selected while unavailable.
- The five available substitutes can replace injured players.
- Substitutions must update match calculations.

Exact injury probabilities and recovery durations are not finalized.

### Automatic substitutions (v1.13)

- At most 3, between minutes 70 and 84, never the goalkeeper, always the same line (the formation stays).
- Behind, an attacker is changed first; ahead, a defender; level, any line.
- The substitute plays with the rating of the player he replaces, so team strength stays the same from kick-off (an injury change too). Losing a player without a replacement still weakens the team.

## 9. ECONOMY

The game uses an in-game currency called coins.

### Starting balance

Every new player starts with 100,000 coins.

### Card value

A card's reference value depends only on its OVR. Card type (Icon, TOTW, UCL and so on) adds no multiplier.

| OVR | Reference value (coins) |
|---|---:|
| 64 and below | 1,000 |
| 65-70 | 1,000 |
| 71 | 1,500 |
| 72 | 2,000 |
| 73 | 2,500 |
| 74 | 3,000 |
| 75 | 4,000 |
| 76 | 5,700 |
| 77 | 8,200 |
| 78 | 11,700 |
| 79 | 16,700 |
| 80 | 25,000 |
| 81 | 32,000 |
| 82 | 42,000 |
| 83 | 55,000 |
| 84 | 72,000 |
| 85 | 100,000 |
| 86 | 140,000 |
| 87 | 200,000 |
| 88 | 290,000 |
| 89 | 420,000 |
| 90 | 600,000 |
| 91 | 900,000 |
| 92 | 1,350,000 |
| 93 | 2,000,000 |
| 94 | 3,000,000 |
| 95 | 4,500,000 |

A 99 card (Michael Owen and Hernán Crespo Icons, owner decision) is worth 10,000,000 (sells for 8,500,000). Because of these two cards the Icons Pack loses only about 3.5% on average instead of 20%.

OVR 76-79 values are accepted suggestions. No card above 95 OVR exists in the current pool.

### Selling

- When a card is sold, the player receives 85% of its reference value, rounded down to a whole coin if needed. With the current table every payout is already a whole number.
- Selling is done to the system. Selling and buying between players belongs to the transfer market (Phase 5).

### Coin sources and uses

Coin sources:

- Selling cards.
- Match victories (when matches exist).
- Other future activities.

Daily tasks and claims do not give coins.

Coin uses:

- Buying packs.
- Buying cards (transfer market, Phase 5).
- Position training (10,000 coins per learned position, see section 5).
- Other future features.

### Pack price target

Pack prices target a long-term average loss of about 20%: the expected sell value of a pack's card should be about 80% of the pack price. With the 85% sell rule, a fair pack price is about 1.0625 times the average reference value of the pack's pool. Prices are fixed reference prices and must be recalculated if a card pool or the value table changes.

Check at v1.6 (card file quickball_cards_100pct.csv, 85% sell rule, equal probability inside each pool):

| Pack | Cards in pool | Average sell value | Pack price | Average loss | Price for exactly 20% loss |
|---|---:|---:|---:|---:|---:|
| Gold | 1,974 | 21,225 | 27,000 | 21.4% | 26,531 |
| Special | 600 | 124,077 | 155,000 | 20.0% | 155,097 |
| Icons | 174 | 436,109 | 550,000 | 20.7% | 545,136 |

Gold and Icons prices stay as set. The Special Pack price was lowered from 168,000 to 155,000 in v1.6 because its pool shrank from 623 to 600 cards. The check must be repeated whenever the card pool changes.

### Rules

- Players should be able to sell cards, buy cards from other players and transfer cards through a controlled market.
- The economy must be server-validated to prevent duplication, unauthorized transfers and coin manipulation.
- All coin changes are recorded in an append-only ledger.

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
- Footballer card database (import from the combined card file, `data/quickball_cards_100pct.csv`).
- Card display.
- Card collection and inventory.
- Minimal coin system: starting balance, append-only ledger.
- Hourly Claim and Bulk Claim.
- Pack system: three packs bought with coins, unopened pack inventory.
- Selling cards to the system at 85% of reference value.
- Daily tasks (match tasks inactive until Phase 4; Gold Pack reward locked until all five tasks are completable).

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

- Source of league data. Country and club come with the card file; the league column is a placeholder ("League") on 11,043 cards, and the values on the other cards have not been checked. Needed for chemistry in Phase 3.
- An anti-farming limit for friend match rewards (the expected value of one win is about 46,000 coins if the card is sold).
- Exact chemistry formula.
- Match engine formulas and event probabilities (cards are decided, see section 7; the rest is still proposed).
- How a sent-off player affects team strength: today strength is built from line averages, so a red card changes it only slightly. A stronger penalty needs a decision.
- Injury probabilities and recovery durations.
- Betting odds formula.
- How OVR, position and chemistry combine into the four functional ratings (Attack, Midfield, Defense, Goalkeeper).
- When and how the six outfield attributes and goalkeeper attributes will be introduced (deferred).

Do not silently decide these details. Propose options and request approval before implementing them.

## 15. BOT CAMPAIGN

- 50 levels. Level n+1 opens after level n is won. A draw is not a win.
- Bot teams: 4-4-2, clubs and all-star sides, special cards allowed; level 50 is an Icon team. List: `src/server/modules/matches/bot-teams.ts`.
- Campaign only: bots have chemistry 100 and every player's rating is OVR + team chemistry / 10 + bench bonus (same as "Takım gücü"). Every bot has five substitutes (`bot-benches.ts`, the best players of the same club outside its eleven) and gets the bench bonus of section 6.
- After any attempt the same level is closed for 1 hour. No daily limit. Cleared levels can be replayed without reward.
- Rewards for the first win only: coins from 10,000 (L1) to 81,000 (L50), 2,275,000 in total; a random card with exactly 78 / 82 / 85 / 88 / 90 OVR at levels 10 / 20 / 30 / 40 / 50 (equal probability). No friend match reward.
- Campaign matches count for the "play a match" and "win a match" daily tasks and for the card match record.

- Admin coin grant (owner request): admins listed in ADMIN_USERNAME can give coins to a player on /admin; logged in the ledger as ADMIN_GRANT.

- Match rating (owner decision): friend matches use OVR + team chemistry / 10, like the campaign. Out of position: -3 (close, or a card side position not activated), -10 (wrong). Card side positions and neighbours of the main position are learned with the paid training (10,000 coins).
- Matches have penalties and in-match injuries (owner decision). No manual substitutions.

- Betting, first version (owner decision): only win / draw / loss on friend matches, game coins, 100-50,000 per bet. A player in the match may only back their own win; friends may pick anything. Odds come from the engine (8% house edge) on the squads locked at accept. The match is played when both are ready; bets are paid after the broadcast and refunded if the match never starts.

- Holo cards are rated 2 above the card file, so their value rises; Special Pack price 155,000 -> 240,000 to keep the ~20% average loss (owner decision).
- Goal bonus: 1,000 coins per goal, friend matches only, no daily cap. Friend matches are limited to 5 a day per player. Friend-match win rewards: coin 46, Gold 35, Special 12, Icons 7. Draw: 5,000 each.

## 16. CARD UPGRADES (owner decision, 2026-12-26)

- A single owned copy can gain at most +3 OVR, never above 95. Other copies do not change.
- Price: base value + all upgrade payments = 110% of the value of the reached rating (90 to 93 = 1,600,000).
- The upgraded rating counts for matches and for the sell value. Upgrades cannot be undone.
- Each level adds 1.2% of the original six-stat total. Round once across all purchased levels, distribute proportionally to original stats and reassign overflow at 99.

## 17. FUT DRAFT (owner decision, 2026-12-26)

- Entry 30,000 coins. One run at a time; a new one opens 1 hour after the last one ended (reward must be claimed). No daily limit.
- One of 5 random formations, then the captain (5 special or Icon cards), then 5 offers for every other place: 11 starters, 5 substitutes and 5 reserves (v1.17; reserves are offered for the same positions as the bench: GK, CB, CM, ST, LW). When the squad is complete the 5 best non-starters are placed on the bench; reserves have no effect on matches. Pool: all cards of 80+ OVR, equal probability. Drafted cards are not added to the collection.
- Chemistry and bench bonus apply as in other matches.
- Up to 4 knockout matches against bots whose players are all rated 97, 99, 101, 103 (recalibrated after the LWB/RWB/CF and position fix). A draw goes to penalties (50/50).
- Reward once, at the end, for 0-4 wins: 0 / 15,000 / 30,000 / 50,000 / 120,000 coins; 4 wins also give 1 unopened Gold Pack.
- Draft matches do not count for daily or weekly tasks or the card match record.
- Draft screen (owner decision, 2026-12-26): pitch with 11 empty places and a bench; captain first, then any empty place in any order (an opened offer must be taken). Cards can be moved or swapped before the first match.
- In a draft every position printed on a card counts in full. No 80+ card is LWB, RWB or CF, so LB/LM, RB/RM and ST/CAM cards stand in for them without a penalty.
