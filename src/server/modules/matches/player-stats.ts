// Reads the match record of cards for the Collection screen. Read only. Server only.
import { prisma } from "@/server/db/client";

export type CardStat = { conceded?: number; cleanSheets?: number; keeperMatches?: number; matches: number; goals: number; assists: number; yellowCards: number; redCards: number };
export const EMPTY_STAT: CardStat = { matches: 0, goals: 0, assists: 0, yellowCards: 0, redCards: 0 };

/** Stat per card id for this player. Cards that never played have no entry (use EMPTY_STAT). */
export async function getPlayerStats(userId: string, cardIds: string[]): Promise<Map<string, CardStat>> {
  if (cardIds.length === 0) return new Map();
  const rows = await prisma.playerStat.findMany({
    where: { userId, cardId: { in: cardIds } },
    select: { card: { select: { positions: true } }, cardId: true, matches: true, goals: true, assists: true, yellowCards: true, redCards: true },
  });
  const result = new Map<string, CardStat>();
  for (const { cardId, card, ...stat } of rows) result.set(cardId, stat);
  if (!rows.some(r => r.card.positions.includes("GK") && r.matches)) return result;
  // Keepers stay on the pitch for the full game. Prefer the immutable lineup map
  // over the copy (which may have been sold since a legacy match).
  const totals = await prisma.$queryRaw<{ id: string; conceded: number; clean: number; games: number }[]>`
    WITH played AS (
      SELECT lineups->'home'->'starters' AS players, lineups->'homeCards' AS ids, "awayScore" AS goals
      FROM "Match" WHERE "homeUserId" = ${userId} AND status = 'PLAYED'
      UNION ALL
      SELECT lineups->'away'->'starters', lineups->'awayCards', "homeScore"
      FROM "Match" WHERE "awayUserId" = ${userId} AND status = 'PLAYED'
      UNION ALL
      SELECT lineups->'home'->'starters', lineups->'homeCards', "botGoals"
      FROM "CampaignMatch" WHERE "userId" = ${userId}
    ), keepers AS (
      SELECT goals, ids, jsonb_path_query_first(players, '$[*] ? (@.position == "GK")')->>'id' AS keeper
      FROM played WHERE goals IS NOT NULL
    )
    SELECT coalesce(ids->>keeper, u."cardId") AS id, sum(goals)::int AS conceded,
      (count(*) FILTER (WHERE goals = 0))::int AS clean, count(*)::int AS games
    FROM keepers LEFT JOIN "UserCard" u ON u.id = keeper AND u."ownerId" = ${userId}
    GROUP BY 1`;
  for (const row of totals) {
    const stat = result.get(row.id);
    if (stat) Object.assign(stat, { conceded: row.conceded, cleanSheets: row.clean, keeperMatches: row.games });
  }
  return result;
}
