// TEMPORARY test tool (owner-approved option 2): gives the owner a few random cards so the
// Collection screen can be seen before claims and packs exist. Remove in steps (c)/(d).
// Pure logic only: no database, no framework imports, unit-tested with node:test.

import { CARD_CATEGORIES, type CardCategoryValue } from "../cards/cards-csv.ts";

export type GrantPool = "claim" | "gold" | "special" | "icon";

/** Same pools as GAME_DESIGN.md section 3 (v1.7): claim = all cards, Special has no Icons. */
export const GRANT_POOLS: Record<GrantPool, readonly CardCategoryValue[]> = {
  claim: CARD_CATEGORIES,
  gold: ["GOLD"],
  special: ["TOTW", "THUNDERSTRUCK", "UCL", "HERO", "WINTER", "SCREAM", "HALL", "UNLEASHED"],
  icon: ["ICON"],
};

export const GRANT_MAX_COUNT = 24;

export function parseGrantInput(pool: unknown, count: unknown): { pool: GrantPool; count: number } | null {
  if (typeof pool !== "string" || !Object.prototype.hasOwnProperty.call(GRANT_POOLS, pool)) return null;
  if (typeof count !== "string" || !/^\d{1,3}$/.test(count.trim())) return null;
  const n = Number(count);
  if (n < 1 || n > GRANT_MAX_COUNT) return null;
  return { pool: pool as GrantPool, count: n };
}

/** `allowed` is the DEV_GRANT_USERNAME environment value: one or more usernames, comma separated. */
export function isDevGrantUser(username: string, allowed: string | undefined): boolean {
  if (!allowed) return false;
  const names = allowed.split(",").map((s) => s.trim().toLowerCase()).filter(Boolean);
  return names.includes(username.trim().toLowerCase());
}

/** Draws with replacement (the same card can come up twice, like the real packs: GAME_DESIGN.md section 3). */
export function pickWithReplacement<T>(items: readonly T[], count: number, randomInt: (max: number) => number): T[] {
  if (items.length === 0) return [];
  const out: T[] = [];
  for (let i = 0; i < count; i++) out.push(items[randomInt(items.length)]);
  return out;
}
