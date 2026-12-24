// Pure campaign rules (GAME_DESIGN.md section 15). No database, no framework imports.
import { BOT_TEAMS, type BotTeam } from "./bot-teams.ts";
import { BOT_BENCHES } from "./bot-benches.ts";
import { benchBonus } from "../../../lib/bench-bonus.ts";
import type { MatchTeam } from "../../../engine/match/types.ts";

export const CAMPAIGN_LEVELS = 50;
/** After any attempt the same level is closed for this long. */
export const CAMPAIGN_RETRY_COOLDOWN_MS = 60 * 60 * 1000;
/** Bots count as full chemistry (owner decision). */
export const BOT_CHEMISTRY = 100;

/** One-time coin reward, index 0 = level 1 (owner-approved table). */
const COIN_REWARDS = [
  10000, 11400, 12900, 14300, 15800, 17200, 18700, 20100, 21600, 23000,
  24500, 25900, 27400, 28800, 30300, 31700, 33200, 34600, 36100, 37500,
  39000, 40400, 41900, 43300, 44800, 46200, 47700, 49100, 50600, 52000,
  53500, 54900, 56400, 57800, 59300, 60700, 62200, 63600, 65100, 66500,
  68000, 69400, 70900, 72300, 73800, 75200, 76700, 78100, 79600, 81000,
] as const;

/** One-time card reward: a random card with exactly this OVR. */
const CARD_REWARD_OVR: Readonly<Record<number, number>> = { 10: 78, 20: 82, 30: 85, 40: 88, 50: 90 };

export function parseLevel(input: unknown): number | null {
  return typeof input === "number" && Number.isInteger(input) && input >= 1 && input <= CAMPAIGN_LEVELS ? input : null;
}

export function levelCoinReward(level: number): number {
  return COIN_REWARDS[level - 1];
}

export function levelCardRewardOvr(level: number): number | null {
  return CARD_REWARD_OVR[level] ?? null;
}

/** A level is open when every level before it has been won. */
export function isLevelUnlocked(level: number, highestCleared: number): boolean {
  return level <= highestCleared + 1;
}

export type RetryStatus = { ready: true } | { ready: false; remainingMs: number };

export function retryStatus(lastAttemptAt: Date | null, now: Date): RetryStatus {
  if (!lastAttemptAt) return { ready: true };
  const remainingMs = lastAttemptAt.getTime() + CAMPAIGN_RETRY_COOLDOWN_MS - now.getTime();
  return remainingMs <= 0 ? { ready: true } : { ready: false, remainingMs };
}

/** Same rule as the Team screen's "Takım gücü": every 10 chemistry = +1 rating. */
export function chemistryBonus(chemistry: number): number {
  return Math.min(100, Math.max(0, chemistry)) / 10;
}

export function getBotTeam(level: number): BotTeam {
  const team = BOT_TEAMS[level - 1];
  if (!team) throw new RangeError(`No bot team for level ${level}`);
  return team;
}

export function teamAverage(team: BotTeam): number {
  return Math.round((team.players.reduce((sum, p) => sum + p[2], 0) / team.players.length) * 10) / 10;
}

export function getBotBench(level: number) {
  return BOT_BENCHES[getBotTeam(level).level - 1];
}

/** Same bench rule as the players' teams (GAME_DESIGN.md v1.13). */
export function botBenchBonus(level: number): number {
  return benchBonus(getBotBench(level).map((p) => p[2]));
}

/** "Takım gücü" of a bot: average OVR plus the chemistry and bench bonuses. */
export function teamPower(team: BotTeam): number {
  return Math.round((teamAverage(team) + chemistryBonus(BOT_CHEMISTRY) + botBenchBonus(team.level)) * 10) / 10;
}

export function botMatchTeam(level: number): MatchTeam {
  const team = getBotTeam(level);
  const bonus = chemistryBonus(BOT_CHEMISTRY) + botBenchBonus(level);
  return {
    name: team.name,
    starters: team.players.map(([position, name, ovr], i) => ({ id: `bot:${level}:${i}`, name, position, rating: ovr + bonus })),
    bench: getBotBench(level).map(([position, name, ovr], i) => ({ id: `bot:${level}:b${i}`, name, position, rating: ovr + bonus })),
  };
}
