import { PRESTIGE_ROSTERS } from "./prestige-rosters.ts";
// Pure campaign rules (GAME_DESIGN.md section 15). No database, no framework imports.
import { BOT_TEAMS, type BotTeam } from "./bot-teams.ts";
import { BOT_BENCHES } from "./bot-benches.ts";
import { squadPower } from "../../../lib/squad-power.ts";
import { grow, totalOf } from "../cards/growth.ts";
import { cardPower } from "../cards/card-attributes.ts";
import type { BotPlayer } from "./bot-teams.ts";
import type { MatchTeam } from "../../../engine/match/types.ts";

import { CHAPTER_SIZE, stageNumber } from "./prestige.ts";

export const CAMPAIGN_LEVELS = CHAPTER_SIZE * 2;

export function campaignProgress(clears: readonly { level: number }[]) {
  const won = new Set(clears.map(c => c.level));
  let level = 0;
  while (level < CAMPAIGN_LEVELS && won.has(level + 1)) level++;
  return level;
}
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

/** First-win coins for Prestige 1, indexed by chapter stage. */
const PRESTIGE_COIN_REWARDS = [
  85000, 87200, 89400, 91700, 93900, 96100, 98300, 100600, 102800, 105000,
  107500, 110000, 112500, 115000, 117500, 120000, 122500, 125000, 127500, 130000,
  132500, 135000, 137500, 140000, 142500, 145000, 147500, 150000, 152500, 155000,
  157500, 160000, 162500, 165000, 167500, 170000, 172500, 175000, 177500, 180000,
  183000, 186000, 189000, 192000, 195000, 198000, 201000, 204000, 207000, 210000,
] as const;

/** One-time card reward: a random card with exactly this OVR. */
const CARD_REWARD_OVR: Readonly<Record<number, number>> = { 10: 78, 20: 82, 30: 85, 40: 88, 50: 90, 60: 84, 70: 86, 80: 88, 90: 90, 100: 92 };

export function parseLevel(input: unknown): number | null {
  return typeof input === "number" && Number.isInteger(input) && input >= 1 && input <= CAMPAIGN_LEVELS ? input : null;
}

export function levelCoinReward(level: number): number {
  const rewards = level > CHAPTER_SIZE ? PRESTIGE_COIN_REWARDS : COIN_REWARDS;
  return rewards[stageNumber(level) - 1];
}

export function levelCardRewardOvr(level: number): number | null {
  return CARD_REWARD_OVR[level] ?? null;
}

/** A level is open when every level before it has been won. */
export function isLevelUnlocked(level: number, highestCleared: number): boolean {
  return parseLevel(level) !== null && level <= highestCleared + 1;
}

export type RetryStatus = { ready: true } | { ready: false; remainingMs: number };

export function retryStatus(lastAttemptAt: Date | null, now: Date): RetryStatus {
  if (!lastAttemptAt) return { ready: true };
  const remainingMs = lastAttemptAt.getTime() + CAMPAIGN_RETRY_COOLDOWN_MS - now.getTime();
  return remainingMs <= 0 ? { ready: true } : { ready: false, remainingMs };
}

function boost([position, name, ovr, id]: BotPlayer): BotPlayer {
  return [position, name, Math.min(99, ovr + 3), id];
}

export function getBotTeam(level: number): BotTeam {
  if (!parseLevel(level)) throw new RangeError(`No bot team for level ${level}`);
  if (level <= CHAPTER_SIZE) return BOT_TEAMS[level - 1];
  const { name, squad } = PRESTIGE_ROSTERS[stageNumber(level) - 1];
  return { level, name, emblem: level === CAMPAIGN_LEVELS ? "ICON" : name, players: squad.slice(0, 11).map(boost) };
}

export function teamAverage(team: BotTeam): number {
  return Math.round((team.players.reduce((sum, p) => sum + p[2], 0) / team.players.length) * 10) / 10;
}

export function getBotBench(level: number) {
  if (level <= CHAPTER_SIZE) return BOT_BENCHES[level - 1];
  return PRESTIGE_ROSTERS[stageNumber(level) - 1].squad.slice(11).map(boost);
}

// Attribute growth needs the original OVR as well as the displayed one.
const original = new Map<string, number>();
for (const { squad } of PRESTIGE_ROSTERS) {
  for (const p of squad) original.set(p[3], p[2]);
}
function botTotal([position, , ovr, id]: BotPlayer) {
  return cardPower({ id, ovr, baseOvr: original.get(id), positions: [position] }).power;
}
// The fixed Prestige squads use the original 93 Alves edition. Its catalog
// key now points to a rebalanced 90 card. Keep the historical attributes
// only for these bots, with the same upgrade rules as every other starter.
function prestigeTotal(player: BotPlayer) {
  const [, , ovr, id] = player;
  if (id === "icon_dani_alves_93_false" && original.get(id) === 93) {
    return totalOf(grow([93, 80, 92, 91, 86, 80], ovr - 93));
  }
  return botTotal(player);
}
function strength(team: BotTeam) {
  const total = team.level > CHAPTER_SIZE ? prestigeTotal : botTotal;
  const base = squadPower(team.players.map(total), getBotBench(team.level).map(total), BOT_CHEMISTRY);
  if (team.level <= CHAPTER_SIZE) return base;
  // Keep the approved Prestige difficulty progression independent of
  // missing vs. native goalkeeper data. Shift every match rating equally
  // so relative player strengths and the displayed team average agree.
  const progress = (stageNumber(team.level) - 1) / (CHAPTER_SIZE - 1);
  const target = 100 + 14.3 * progress;
  const bonus = target - base.power;
  return {
    bench: base.bench,
    power: base.power + bonus,
    matchValue: (total: number) => base.matchValue(total) + bonus,
  };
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
  const total = level > CHAPTER_SIZE ? prestigeTotal : botTotal;
  const player = (p: BotPlayer, id: string) => ({
    id, name: p[1], position: p[0], rating: matchValue(total(p))
  });
  return {
    name: team.name,
    starters: team.players.map((p, i) => player(p, `bot:${level}:${i}`)),
    bench: getBotBench(level).map((p, i) => player(p, `bot:${level}:b${i}`)),
  };
}
