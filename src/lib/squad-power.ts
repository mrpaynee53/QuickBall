// Use the same units for lineup previews, opponents and the match engine.
// Every +1 in any of the six fields is exactly one point before normalization.
export const BENCH_SHARE = 0.2;
const SCALE = 60;
export function squadPower(starters: readonly number[], substitutes: readonly number[], chemistry: number) {
  const sum = (a: readonly number[]) => a.reduce((n, v) => n + v, 0);
  const multiplier = (1 + Math.min(100, Math.max(0, chemistry)) / 1000) / SCALE;
  const bench = sum(substitutes.slice(0, 5)) * BENCH_SHARE * multiplier;
  const power = sum(starters.slice(0, 11)) * multiplier + bench;
  // The engine averages 11 individual match values. This preserves that
  // identity with no rounding until the UI, including short or empty benches.
  const matchValue = (total: number) => total * 11 * multiplier + bench;
  return { power, bench: Math.round(bench * 10) / 10, matchValue };
}
