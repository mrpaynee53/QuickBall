// Pure betting rules (1-X-2 only, game coins only). Odds are whole hundredths: 250 = 2.50.
import { simulateMatch } from "../../../engine/match/index.ts";
import type { MatchTeam } from "../../../engine/match/index.ts";

export type Pick = "home" | "draw" | "away";
export const MIN_BET = 100;
export const MAX_BET = 50_000;
const HOUSE = 0.92;
const RUNS = 2000;

/** Odds from the engine itself, so a weak squad gets long odds and its opponent very short ones. */
export function matchOdds(seed: string, home: MatchTeam, away: MatchTeam): Record<Pick, number> {
  const count = { home: 0, draw: 0, away: 0 };
  for (let i = 0; i < RUNS; i++) count[simulateMatch({ seed: `${seed}:${i}`, home, away }).winner]++;
  const odds = (n: number) => Math.round(Math.min(20, Math.max(1, (HOUSE * RUNS) / Math.max(1, n))) * 100);
  return { home: odds(count.home), draw: odds(count.draw), away: odds(count.away) };
}

/** A player in the match may only back their own win; friends watching may pick anything. */
export function allowedPicks(side: "home" | "away" | null): Pick[] {
  return side ? [side] : ["home", "draw", "away"];
}

export function parseStake(input: unknown): number | null {
  return typeof input === "number" && Number.isInteger(input) && input >= MIN_BET && input <= MAX_BET ? input : null;
}

export const payoutFor = (stake: number, odds: number): number => Math.floor((stake * odds) / 100);
