// Bench bonus (GAME_DESIGN.md v1.13). Pure: used by the match team and by the squad screens.
export const BENCH_SIZE = 5;

/** Average OVR over all five bench places (an empty place counts as 0). */
export function benchAverage(benchOvrs: readonly number[]): number {
  return benchOvrs.reduce((sum, ovr) => sum + ovr, 0) / BENCH_SIZE;
}

/** Added to the team's strength: (bench average - 70) / 5, between 0 and 5, one decimal. */
export function benchBonus(benchOvrs: readonly number[]): number {
  return Math.round(Math.min(5, Math.max(0, (benchAverage(benchOvrs) - 70) / 5)) * 10) / 10;
}
