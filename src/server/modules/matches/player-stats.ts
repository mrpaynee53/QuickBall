// Reads the match record of cards for the Collection screen. Read only. Server only.
import { prisma } from "@/server/db/client";

export type CardStat = { matches: number; goals: number; assists: number; yellowCards: number; redCards: number };
export const EMPTY_STAT: CardStat = { matches: 0, goals: 0, assists: 0, yellowCards: 0, redCards: 0 };

/** Stat per card id for this player. Cards that never played have no entry (use EMPTY_STAT). */
export async function getPlayerStats(userId: string, cardIds: string[]): Promise<Map<string, CardStat>> {
  if (cardIds.length === 0) return new Map();
  const rows = await prisma.playerStat.findMany({
    where: { userId, cardId: { in: cardIds } },
    select: { cardId: true, matches: true, goals: true, assists: true, yellowCards: true, redCards: true },
  });
  return new Map(rows.map(({ cardId, ...stat }) => [cardId, stat]));
}
