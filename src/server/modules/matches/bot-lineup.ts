// Picks the formation in which a bot team's eleven sit most naturally. Pure: display only,
// the players and their strength in a match do not change.
import { FORMATIONS, formationLayout, type Formation, type Position } from "../squad/formations.ts";
import { positionFit } from "../squad/position-fit.ts";

const SCORE = { exact: 100, close: 40, wrong: 0 } as const;
/** Tried first, so they win a tie. */
const COMMON = ["4-3-3", "4-4-2", "4-2-3-1"];

/** `players[0]` is the goalkeeper. `order[slot]` = index of the player standing in that slot. */
export function bestFormation(players: readonly (readonly string[])[]): { formation: Formation; order: number[] } {
  const rank = (f: Formation) => (COMMON.includes(f.id) ? COMMON.indexOf(f.id) : COMMON.length);
  let best: { score: number; formation: Formation; order: number[] } | null = null;

  for (const formation of [...FORMATIONS].sort((a, b) => rank(a) - rank(b))) {
    const slots: Position[] = formationLayout(formation).slice(1).map((s) => s.position);
    // Best assignment of the 10 outfield players: dp over the set of players already placed.
    const dp = new Array<{ score: number; order: number[] } | undefined>(1 << slots.length);
    dp[0] = { score: 0, order: [] };
    for (let used = 0; used < dp.length; used++) {
      const state = dp[used];
      if (!state || state.order.length === slots.length) continue;
      const slot = slots[state.order.length];
      for (let p = 0; p < slots.length; p++) {
        if (used & (1 << p)) continue;
        const score = state.score + SCORE[positionFit(players[p + 1], players[p + 1], slot)];
        const next = used | (1 << p);
        if (!dp[next] || score > dp[next]!.score) dp[next] = { score, order: [...state.order, p + 1] };
      }
    }
    const full = dp[dp.length - 1]!;
    if (!best || full.score > best.score) best = { score: full.score, formation, order: [0, ...full.order] };
  }
  return { formation: best!.formation, order: best!.order };
}
