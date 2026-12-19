// Pure position training rules (GAME_DESIGN.md section 5, v1.8). No database, no framework imports.
//  - Price: one flat price for every learned position.
//  - A card can learn the "close" positions of its ORIGINAL positions (the same neighbour table the team screen uses
//    for the yellow frame). Learned positions are never used as a new starting point, so a card cannot drift far away.
import type { Position } from "../squad/formations.ts";
import { closePositions } from "../squad/position-fit.ts";

export const POSITION_TRAINING_PRICE = 10_000;

const ORDER: readonly Position[] = ["GK", "CB", "LB", "RB", "LWB", "RWB", "CDM", "CM", "CAM", "LM", "RM", "LW", "RW", "CF", "ST"];

export function isPosition(value: unknown): value is Position {
  return typeof value === "string" && (ORDER as readonly string[]).includes(value);
}

/** Positions this card could still learn, in pitch order (goalkeeper to striker). */
export function learnablePositions(cardPositions: readonly string[], learned: readonly string[]): Position[] {
  const known = new Set<string>([...cardPositions, ...learned]);
  const out = new Set<Position>();
  for (const base of cardPositions) {
    if (!isPosition(base)) continue;
    for (const near of closePositions(base)) if (!known.has(near)) out.add(near);
  }
  return ORDER.filter((p) => out.has(p));
}

/** The card with the player's learned positions added after its own, so every screen treats them as real positions. */
export function withLearnedPositions<T extends { id: string; positions: readonly string[] }>(card: T, learned: ReadonlyMap<string, string[]>): T {
  const extra = learned.get(card.id);
  return extra && extra.length > 0 ? ({ ...card, positions: [...card.positions, ...extra] } as T) : card;
}
