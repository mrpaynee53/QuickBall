// Shirt numbers. Pure: used by the team screen and the match pitch.

/** Usual numbers per position, tried in order. */
const USUAL: Record<string, number[]> = {
  GK: [1, 13], RB: [2], RWB: [2], LB: [3], LWB: [3], CB: [4, 5, 15], CDM: [6, 16], CM: [8, 6, 16],
  CAM: [10], RM: [7], RW: [7], LM: [11], LW: [11], CF: [9, 10], ST: [9, 19],
};

/** A number for every player: the chosen one, otherwise a free one that suits the position. */
export function shirtNumbers(players: readonly { id: string; position: string; number?: number | null }[]): Map<string, number> {
  const out = new Map<string, number>();
  const used = new Set<number>();
  for (const p of players) {
    if (p.number && !used.has(p.number)) {
      out.set(p.id, p.number);
      used.add(p.number);
    }
  }
  for (const p of players) {
    if (out.has(p.id)) continue;
    let n = USUAL[p.position]?.find((x) => !used.has(x)) ?? 12;
    while (used.has(n)) n++;
    out.set(p.id, n);
    used.add(n);
  }
  return out;
}
