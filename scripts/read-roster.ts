import { readFileSync } from "node:fs";
import { resolve } from "node:path";

export const DEFAULT_FILE = "data/quickball_cards_100pct.csv";

// QuickBall additions use the base CSV's column order, without a second header.
// Explicit custom imports stay independent of the game's own roster.
export function readRoster(file = DEFAULT_FILE): string {
  const base = readFileSync(file, "utf8");
  if (resolve(file) !== resolve(DEFAULT_FILE)) return base;
  const extra = readFileSync("data/quickball-extra-rows.csv", "utf8");
  return base.trimEnd() + "\n" + extra;
}
