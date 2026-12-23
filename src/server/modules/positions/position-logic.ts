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

/**
 * Positions this card can still buy, in pitch order: the side positions printed on it (not bought yet) and the
 * neighbours of its MAIN position (owner decision), so a striker never learns centre back.
 */
export function learnablePositions(cardPositions: readonly string[], learned: readonly string[]): Position[] {
  const main = cardPositions[0];
  const out = new Set<string>(cardPositions.slice(1));
  if (isPosition(main)) for (const near of closePositions(main)) out.add(near);
  for (const p of learned) out.delete(p);
  if (main) out.delete(main);
  return ORDER.filter((p) => out.has(p));
}

/** The card with the player's activated/trained positions: listed once in `positions`, and in `learned`. */
export function withLearnedPositions<T extends { id: string; positions: readonly string[] }>(card: T, learned: ReadonlyMap<string, string[]>): T & { learned?: string[] } {
  const extra = learned.get(card.id);
  return extra && extra.length > 0 ? ({ ...card, positions: [...new Set([...card.positions, ...extra])], learned: extra } as T & { learned: string[] }) : card;
}
