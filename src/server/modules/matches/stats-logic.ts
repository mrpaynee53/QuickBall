// Pure: what one side's players earned in one finished match. No database, no framework imports.
import type { MatchEvent, MatchTeam, Side } from "../../../engine/match/types.ts";

export type StatDelta = { cardId: string; matches: number; goals: number; assists: number; yellowCards: number; redCards: number };

/**
 * `cardIdOf` maps a match player id (a UserCard id) to its card. A player has an appearance when he starts or
 * comes on as a substitute. Players that are not in `cardIdOf` (bot players) are skipped.
 */
export function computeSideStats(
  team: MatchTeam,
  cardIdOf: Readonly<Record<string, string>>,
  events: readonly MatchEvent[],
  side: Side,
): StatDelta[] {
  const appeared = new Set(team.starters.map((p) => p.id));
  for (const e of events) {
    if (e.type === "substitution" && e.team === side && e.playerId) appeared.add(e.playerId);
  }

  const byCard = new Map<string, StatDelta>();
  const get = (playerId?: string): StatDelta | null => {
    const cardId = playerId ? cardIdOf[playerId] : undefined;
    if (!cardId) return null;
    let d = byCard.get(cardId);
    if (!d) {
      d = { cardId, matches: 0, goals: 0, assists: 0, yellowCards: 0, redCards: 0 };
      byCard.set(cardId, d);
    }
    return d;
  };

  for (const id of appeared) {
    const d = get(id);
    if (d) d.matches++;
  }
  for (const e of events) {
    if (e.team !== side) continue;
    if (e.type === "goal") {
      const scorer = get(e.playerId);
      if (scorer) scorer.goals++;
      const assister = get(e.assistId);
      if (assister) assister.assists++;
    } else if (e.type === "yellow_card") {
      const d = get(e.playerId);
      if (d) d.yellowCards++;
    } else if (e.type === "red_card") {
      const d = get(e.playerId);
      if (d) d.redCards++;
    }
  }
  return [...byCard.values()];
}
