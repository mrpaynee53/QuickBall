// TEMPORARY test bot team. Pure: no database, no framework imports, unit-tested with node:test.
// Every bot player has the same rating, set by the level. These numbers are test values only, not game rules.
import type { MatchPlayer, MatchTeam, Position } from "../../../engine/match/types.ts";
import type { BotLevel } from "../social/social-logic.ts";
import { formationLayout, getFormation } from "../squad/formations.ts";

export const BOT_LEVEL_RATING: Readonly<Record<BotLevel, number>> = { easy: 62, medium: 76, hard: 88 };
export const BOT_TEAM_NAME = "Test Botu";
const BENCH: readonly Position[] = ["CB", "CM", "CAM", "ST", "LW"];

/** 4-3-3 with 11 starters (one goalkeeper) and 5 substitutes, all rated by the level. */
export function buildBotTeam(level: BotLevel): MatchTeam {
  const rating = BOT_LEVEL_RATING[level];
  const formation = getFormation("4-3-3");
  if (!formation) throw new Error("Formation 4-3-3 is missing");
  const starters: MatchPlayer[] = formationLayout(formation).map((slot) => ({
    id: `bot-${slot.index}`,
    name: `Bot ${slot.position} ${slot.index + 1}`,
    position: slot.position,
    rating,
  }));
  const bench: MatchPlayer[] = BENCH.map((position, i) => ({
    id: `bot-b${i}`,
    name: `Bot Yedek ${i + 1}`,
    position,
    rating,
  }));
  return { name: BOT_TEAM_NAME, starters, bench };
}
