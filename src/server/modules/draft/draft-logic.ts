// Pure Quick Draft rules (GAME_DESIGN.md section 17). No database, no framework imports.

export const DRAFT_ENTRY = 30_000;
export const DRAFT_MIN_OVR = 80;
export const DRAFT_OPTIONS = 5;
export const DRAFT_ROUNDS = 4;
/** Match rating of every bot player, per round. Tuned by simulation: recalibrate if pool or chemistry changes. */
export const DRAFT_OPPONENTS = [94, 99, 101, 103] as const;
export const DRAFT_COOLDOWN_MS = 60 * 60 * 1000;
/** Total coins for 0-4 wins, paid once when the run ends. Champions also get one unopened Gold Pack. */
export const DRAFT_COINS = [0, 15_000, 30_000, 50_000, 120_000] as const;

export function cooldownLeft(endedAt: Date | null, now: Date): number {
  return endedAt ? Math.max(0, endedAt.getTime() + DRAFT_COOLDOWN_MS - now.getTime()) : 0;
}

/** `count` different items. `randomInt(max)` returns an integer in [0, max). */
export function sample<T>(items: readonly T[], count: number, randomInt: (max: number) => number): T[] {
  const rest = [...items];
  const out: T[] = [];
  while (out.length < count && rest.length > 0) out.push(rest.splice(randomInt(rest.length), 1)[0]);
  return out;
}

/** Penalties after a draw: 5 kicks each, then sudden death. Both sides score 75% of kicks. */
export function shootout(randomInt: (max: number) => number): { home: number; away: number } {
  let home = 0;
  let away = 0;
  for (let kick = 1; ; kick++) {
    if (randomInt(4) < 3) home++;
    if (randomInt(4) < 3) away++;
    const left = Math.max(0, 5 - kick);
    if (Math.abs(home - away) > left) return { home, away };
  }
}

/** Positions no 80+ card has, served by cards of these positions. */
export const DRAFT_STAND_INS: Readonly<Record<string, readonly string[]>> = { LWB: ["LB", "LM"], RWB: ["RB", "RM"], CF: ["ST", "CAM"] };
export const BENCH_POSITIONS = ["GK", "CB", "CM", "ST", "LW"] as const;
/** A draft squad: 11 starters, 5 substitutes and 5 reserves. Reserves have no effect on the match. */
export const DRAFT_STARTERS = 11;
export const DRAFT_BENCH = 5;
export const DRAFT_RESERVES = 5;
export const DRAFT_SQUAD_SIZE = DRAFT_STARTERS + DRAFT_BENCH + DRAFT_RESERVES;

/** The position offered for a bench or reserve place (the reserves repeat the bench positions). */
export const benchPosition = (slot: number): string => BENCH_POSITIONS[(slot - DRAFT_STARTERS) % DRAFT_BENCH];

/** Sorts everything after the starters by rating: the best five become the substitutes, the rest reserves.
 * Empty places go last. The captain mark follows its card. */
export function arrangeBench(
  picks: readonly (string | null)[],
  captainSlot: number | null,
  ovrOf: (id: string) => number,
): { picks: (string | null)[]; captainSlot: number | null } {
  const rating = (id: string | null) => (id ? ovrOf(id) : -1);
  const out = [...picks.slice(0, DRAFT_STARTERS), ...picks.slice(DRAFT_STARTERS).sort((a, b) => rating(b) - rating(a))];
  const captain = captainSlot === null ? null : picks[captainSlot];
  return { picks: out, captainSlot: captain ? out.indexOf(captain) : captainSlot };
}

export function draftFits(positions: readonly string[], slot: string): boolean {
  return positions.includes(slot) || (DRAFT_STAND_INS[slot] ?? []).some((p) => positions.includes(p));
}

/** In a draft every position on the card counts in full, and so does a stand-in for LWB, RWB and CF. */
export function draftPositions(positions: readonly string[], slot: string | null): string[] {
  return slot && draftFits(positions, slot) ? [...new Set([...positions, slot])] : [...positions];
}
