import { MAX_UPGRADE } from "../upgrades/upgrade-logic.ts";

export const totalOf = (a: readonly number[]) => a.reduce((s, x) => s+x, 0);

// Round the cumulative bonus once, always using the original six stats.
// Webster apportionment gives each level a prefix of the same allocation:
// no stat can fall on a later upgrade, even when another reaches 99.
export function grow(base: readonly number[], levels: number) {
  const result = [...base];
  const steps = Math.max(0, Math.min(MAX_UPGRADE, Math.trunc(levels)));
  const bonus = Math.round(totalOf(base) * 12 * steps / 1000);
  for (let point = 0; point < bonus; point++) {
    let next = -1;
    let best = -1;
    for (let i = 0; i < base.length; i++) {
      if (result[i] >= 99) continue;
      const score = base[i] / (2 * (result[i] - base[i]) + 1);
      if (score > best) {
        best = score;
        next = i;
      }
    }
    if (next < 0) break;
    result[next]++;
  }
  return result;
}
