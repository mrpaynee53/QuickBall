// Pure rules for selling many owned copies at once. Unit-tested with node:test.
import { sellValueOrNull } from "../economy/economy-logic.ts";

export type OwnedCopy = { id: string; cardId: string; ovr: number };

/**
 * "selected": every copy of the given cards. "duplicates": every extra copy, one of each card stays.
 * `copies` must be ordered oldest first. Cards without a defined value are never sold.
 */
export function planBulkSell(copies: OwnedCopy[], mode: "selected" | "duplicates", cardIds: readonly string[] = []) {
  const wanted = new Set(cardIds);
  const kept = new Set<string>();
  const ids: string[] = [];
  let payout = 0;
  for (const c of copies) {
    const value = sellValueOrNull(c.ovr);
    if (value === null) continue;
    if (mode === "selected") {
      if (!wanted.has(c.cardId)) continue;
    } else if (!kept.has(c.cardId)) {
      kept.add(c.cardId);
      continue;
    }
    ids.push(c.id);
    payout += value;
  }
  return { ids, payout };
}
