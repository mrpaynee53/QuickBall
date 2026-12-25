// Pure squad editing rules. A squad is 16 slots: 0-10 starters, 11-15 substitutes.
// Rules (owner approved): one squad per player; a copy sits in at most one slot; the same FOOTBALLER
// can appear only once in a squad, even with two different cards (GAME_DESIGN.md v1.8).
import { SLOT_COUNT } from "./formations.ts";

export type SlotEntry = { userCardId: string; cardId: string; playerKey?: string };
export type SquadState = (SlotEntry | null)[];
export type EditResult = { ok: true; state: SquadState } | { ok: false; error: string; status: number };

/** Identifies a footballer across card versions. The country keeps most namesakes apart. */
export function playerKey(normName: string, country: string | null): string {
  return `${normName}|${country ?? ""}`;
}

const samePlayer = (a: SlotEntry, b: SlotEntry): boolean =>
  a.cardId === b.cardId || (a.playerKey !== undefined && a.playerKey === b.playerKey);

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
  // The target slot is excluded: replacing a footballer with another of his cards is allowed.
  if (next.some((s, i) => i !== slotIndex && s !== null && samePlayer(s, entry))) {
    return bad("Bu oyuncu zaten takımında.", 409);
  }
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

/**
 * True when no copy and no card appears twice. Used as a safety check before writing. The footballer
 * rule is not checked here, so squads saved before v1.8 can still be edited and fixed.
 */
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
  | { action: "autobench" }
  | { action: "number"; slotIndex: number; number: number | null };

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
    case "number": {
      const n = body.number;
      const valid = n === null || (typeof n === "number" && Number.isInteger(n) && n >= 1 && n <= 99);
      return isSlotIndex(body.slotIndex) && valid ? { action: "number", slotIndex: body.slotIndex, number: n as number | null } : null;
    }
    case "autobench":
      return { action: "autobench" };
    default:
      return null;
  }
}
