// Pure squad editing rules. A squad is 16 slots: 0-10 starters, 11-15 substitutes.
// Rules (owner approved): one squad per player; a copy sits in at most one slot; the same CARD can
// appear only once in a squad (two copies of one card cannot both be in it).
import { SLOT_COUNT } from "./formations.ts";

export type SlotEntry = { userCardId: string; cardId: string };
export type SquadState = (SlotEntry | null)[];
export type EditResult = { ok: true; state: SquadState } | { ok: false; error: string; status: number };

export const emptySquad = (): SquadState => Array.from({ length: SLOT_COUNT }, () => null);

export function isSlotIndex(n: unknown): n is number {
  return typeof n === "number" && Number.isInteger(n) && n >= 0 && n < SLOT_COUNT;
}

const bad = (error: string, status = 400): EditResult => ({ ok: false, error, status });

/** Put an owned copy into a slot. A copy already in the squad moves (swapping with the slot's player). */
export function placeCard(state: SquadState, slotIndex: number, entry: SlotEntry): EditResult {
  if (!isSlotIndex(slotIndex)) return bad("Geçersiz yuva.");
  const next = [...state];
  const from = next.findIndex((s) => s?.userCardId === entry.userCardId);
  if (from === slotIndex) return { ok: true, state: next };
  if (from !== -1) {
    next[from] = next[slotIndex];
    next[slotIndex] = entry;
    return { ok: true, state: next };
  }
  const sameCard = next.findIndex((s, i) => s?.cardId === entry.cardId && i !== slotIndex);
  if (sameCard !== -1) return bad("Bu kart zaten takımında.", 409);
  next[slotIndex] = entry;
  return { ok: true, state: next };
}

export function removeCard(state: SquadState, slotIndex: number): EditResult {
  if (!isSlotIndex(slotIndex)) return bad("Geçersiz yuva.");
  const next = [...state];
  next[slotIndex] = null;
  return { ok: true, state: next };
}

export function swapSlots(state: SquadState, a: number, b: number): EditResult {
  if (!isSlotIndex(a) || !isSlotIndex(b)) return bad("Geçersiz yuva.");
  const next = [...state];
  [next[a], next[b]] = [next[b], next[a]];
  return { ok: true, state: next };
}

/** True when no copy and no card appears twice. Used as a safety check before writing. */
export function isValidSquad(state: SquadState): boolean {
  if (state.length !== SLOT_COUNT) return false;
  const copies = new Set<string>();
  const cards = new Set<string>();
  for (const s of state) {
    if (!s) continue;
    if (copies.has(s.userCardId) || cards.has(s.cardId)) return false;
    copies.add(s.userCardId);
    cards.add(s.cardId);
  }
  return true;
}

/** Average OVR of the starters (display only; NOT the match strength formula, which is undecided). */
export function starterAverage(starterOvrs: readonly number[]): number | null {
  if (starterOvrs.length === 0) return null;
  return Math.round((starterOvrs.reduce((a, b) => a + b, 0) / starterOvrs.length) * 10) / 10;
}

export type TeamAction =
  | { action: "formation"; formation: string }
  | { action: "place"; slotIndex: number; userCardId: string }
  | { action: "remove"; slotIndex: number }
  | { action: "swap"; a: number; b: number }
  | { action: "autobench" };

export function parseTeamAction(body: Record<string, unknown> | null): TeamAction | null {
  if (!body) return null;
  const id = (v: unknown) => (typeof v === "string" && v.length > 0 && v.length <= 200 ? v : null);
  switch (body.action) {
    case "formation": {
      const formation = id(body.formation);
      return formation ? { action: "formation", formation } : null;
    }
    case "place": {
      const userCardId = id(body.userCardId);
      return isSlotIndex(body.slotIndex) && userCardId ? { action: "place", slotIndex: body.slotIndex, userCardId } : null;
    }
    case "remove":
      return isSlotIndex(body.slotIndex) ? { action: "remove", slotIndex: body.slotIndex } : null;
    case "swap":
      return isSlotIndex(body.a) && isSlotIndex(body.b) ? { action: "swap", a: body.a, b: body.b } : null;
    case "autobench":
      return { action: "autobench" };
    default:
      return null;
  }
}
