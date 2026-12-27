// Pure campaign rules (GAME_DESIGN.md section 15). No database, no framework imports.
import { BOT_TEAMS, type BotTeam } from "./bot-teams.ts";
import { BOT_BENCHES } from "./bot-benches.ts";
import { squadPower } from "../../../lib/squad-power.ts";
import { cardPower } from "../cards/card-attributes.ts";
import type { BotPlayer } from "./bot-teams.ts";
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

function botTotal([position, , ovr, id]: BotPlayer) {
  return cardPower({ id, ovr, positions: [position] }).power;
}
function strength(team: BotTeam) {
  return squadPower(team.players.map(botTotal), getBotBench(team.level).map(botTotal), BOT_CHEMISTRY);
}
export function botBenchBonus(level: number): number {
  return strength(getBotTeam(level)).bench;
}
export function teamPower(team: BotTeam): number {
  return Math.round(strength(team).power * 10) / 10;
}
export function botMatchTeam(level: number): MatchTeam {
  const team = getBotTeam(level);
  const { matchValue } = strength(team);
  const player = (p: BotPlayer, id: string) => ({
    id, name: p[1], position: p[0], rating: matchValue(botTotal(p))
  });
  return {
    name: team.name,
    starters: team.players.map((p, i) => player(p, `bot:${level}:${i}`)),
    bench: getBotBench(level).map((p, i) => player(p, `bot:${level}:b${i}`)),
  };
}
