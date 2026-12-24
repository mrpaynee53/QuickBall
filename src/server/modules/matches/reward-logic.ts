// Pure match reward rules (GAME_DESIGN.md v1.9). No database, no framework imports, unit-tested with node:test.
//  - Win: ONE reward is drawn from the table below (weights add up to 100).
//  - Draw: both players get 5,000 coins. Loss: nothing.
//  - No rewards in matches against the test bot.

export type PackKind = "GOLD" | "SPECIAL" | "ICONS";
export type Reward = { kind: "COIN"; amount: number } | { kind: "PACK"; pack: PackKind };

export const WIN_REWARDS: readonly { reward: Reward; weight: number }[] = [
  { reward: { kind: "COIN", amount: 10_000 }, weight: 46 },
  { reward: { kind: "PACK", pack: "GOLD" }, weight: 35 },
  { reward: { kind: "PACK", pack: "SPECIAL" }, weight: 12 },
  { reward: { kind: "PACK", pack: "ICONS" }, weight: 7 },
];
export const DRAW_REWARD_COINS = 5_000;

/** Coins per goal scored in a friend match (paid only in the rewarded matches of the day, see match-limit.ts). */
export const GOAL_BONUS = 1_000;

const TOTAL_WEIGHT = WIN_REWARDS.reduce((sum, r) => sum + r.weight, 0);

/** `randomInt(max)` must return an integer in [0, max). The server passes crypto.randomInt. */
export function pickWinReward(randomInt: (max: number) => number): Reward {
  let roll = randomInt(TOTAL_WEIGHT);
  for (const { reward, weight } of WIN_REWARDS) {
    if (roll < weight) return reward;
    roll -= weight;
  }
  return WIN_REWARDS[WIN_REWARDS.length - 1].reward;
}

export function rewardsFor(winner: "home" | "away" | "draw", randomInt: (max: number) => number): { home: Reward | null; away: Reward | null } {
  if (winner === "draw") {
    return { home: { kind: "COIN", amount: DRAW_REWARD_COINS }, away: { kind: "COIN", amount: DRAW_REWARD_COINS } };
  }
  const reward = pickWinReward(randomInt);
  return winner === "home" ? { home: reward, away: null } : { home: null, away: reward };
}

/** Stored on the match row: "COIN:10000" or "PACK:GOLD". */
export function encodeReward(r: Reward): string {
  return r.kind === "COIN" ? `COIN:${r.amount}` : `PACK:${r.pack}`;
}

const PACK_LABEL: Record<string, string> = { GOLD: "Gold Pack", SPECIAL: "Special Pack", ICONS: "Icons Pack" };

/** Text for the match screen. Null for no reward or an unknown code. */
export function rewardLabel(code: string | null): string | null {
  if (!code) return null;
  const [kind, value] = code.split(":");
  if (kind === "COIN") {
    const n = Number(value);
    return Number.isFinite(n) ? `${n.toLocaleString("tr-TR")} coin` : null;
  }
  if (kind === "PACK" && PACK_LABEL[value]) return `${PACK_LABEL[value]} (Paketler sayfasında açabilirsin)`;
  return null;
}
