<!-- GAME_DESIGN.md içine ekle: ilk madde CHANGELOG'un en üstüne, bölüm 15 dosyanın sonuna. -->

- **v1.8** – 50 levellik bot kampanyası eklendi (bölüm 15). Diğer kurallar değişmedi.

## 15. BOT CAMPAIGN

- 50 levels. Level n+1 opens after level n is won. A draw is not a win.
- Bot teams: 4-4-2, clubs and all-star sides, special cards allowed; level 50 is an Icon team. List: `bot-teams.ts`.
- Bots have chemistry 100. In a match every player's rating is OVR + team chemistry / 10 (same as "Takım gücü").
- After any attempt the same level is closed for 1 hour. No daily limit.
- Rewards are paid for the first win only: coins from 10,000 (L1) to 81,000 (L50), 2,275,000 in total; random card with exactly 78 / 82 / 85 / 88 / 90 OVR at levels 10 / 20 / 30 / 40 / 50 (equal probability).
- Cleared levels can be replayed without reward.
