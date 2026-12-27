// Pure rules of card upgrades (GAME_DESIGN.md section 16). Unit-tested with node:test.
import { cardReferenceValue } from "../economy/economy-logic.ts";

export const MAX_UPGRADE = 3;
const MAX_RATING = 95; // the value table ends here

/** Coins paid in total for `levels` upgrades: base card + this = 110% of buying the higher rating directly. */
function totalCost(base: number, levels: number): number {
  return levels === 0 ? 0 : Math.round((cardReferenceValue(base + levels) * 110) / 100) - cardReferenceValue(base);
}

/** Price of adding `add` points to a copy that already has `current`; null when not allowed. */
export function upgradePrice(base: number, current: number, add: number): number | null {
  if (![base, current, add].every(Number.isInteger) || base < 1 || current < 0 || add < 1) return null;
  if (current + add > MAX_UPGRADE || base + current + add > MAX_RATING) return null;
  return totalCost(base, current + add) - totalCost(base, current);
}

export function upgraded<T extends { ovr: number }>(card: T, upgrade: number): T {
  return upgrade ? { ...card, baseOvr: card.ovr, ovr: card.ovr + upgrade } : card;
}

/** Cards sorted by the rating shown to the owner (best copy, upgrades included), then name. */
export function sortByUpgradedOvr<T extends { id: string; ovr: number; playerName: string; owners: { upgrade: number }[] }>(cards: readonly T[]): T[] {
  const best = (c: T) => c.ovr + Math.max(0, ...c.owners.map((o) => o.upgrade));
  return [...cards].sort((a, b) => best(b) - best(a) || a.playerName.localeCompare(b.playerName, "tr") || a.id.localeCompare(b.id));
}
