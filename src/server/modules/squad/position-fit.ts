// How well a card fits a formation slot (owner decision, shown as the card frame colour):
//   exact -> green  (the slot position is one of the card's positions, or a learned position): full chemistry later
//   close -> yellow (a neighbouring position, e.g. LW in an LM slot): half chemistry later
//   wrong -> red    (anything else): low chemistry later
// Chemistry itself is NOT built yet (Phase 3b); this only decides the frame.
// PROPOSAL: the table of "close" pairs below is not approved yet. Edit CLOSE_PAIRS only.
import type { Position } from "./formations.ts";

export type Fit = "exact" | "close" | "wrong";

const CLOSE_PAIRS: readonly [Position, Position][] = [
  ["LB", "LWB"], ["RB", "RWB"],
  ["LWB", "LM"], ["RWB", "RM"],
  ["LM", "LW"], ["RM", "RW"],
  ["CB", "CDM"],
  ["CDM", "CM"], ["CM", "CAM"],
  ["CAM", "CF"], ["CF", "ST"],
  ["CF", "LW"], ["CF", "RW"],
  ["CAM", "LM"], ["CAM", "RM"],
  ["CM", "LM"], ["CM", "RM"],
];

const CLOSE = new Map<Position, Set<Position>>();
for (const [a, b] of CLOSE_PAIRS) {
  if (!CLOSE.has(a)) CLOSE.set(a, new Set());
  if (!CLOSE.has(b)) CLOSE.set(b, new Set());
  CLOSE.get(a)!.add(b);
  CLOSE.get(b)!.add(a);
}

export function closePositions(position: Position): readonly Position[] {
  return [...(CLOSE.get(position) ?? [])];
}

/**
 * `cardPositions[0]` is the card's main position. `learned` = positions the player activated or trained.
 * A side position on the card that is not activated yet only counts as close.
 */
export function positionFit(cardPositions: readonly string[], learned: readonly string[], slot: Position): Fit {
  if (cardPositions[0] === slot || learned.includes(slot)) return "exact";
  const known = new Set<string>([...cardPositions, ...learned]);
  if (known.has(slot)) return "close";
  const near = CLOSE.get(slot);
  if (near) for (const p of near) if (known.has(p)) return "close";
  return "wrong";
}

/** Rating points lost in a match for playing out of position (owner decision: a sleeping side position is -3). */
export const FIT_PENALTY: Readonly<Record<Fit, number>> = { exact: 0, close: 3, wrong: 10 };
