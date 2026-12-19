// Pure market rules (GAME_DESIGN.md v1.8). No database, no framework imports.
// The market is a system shop: every card is always for sale at its reference value,
// no commission, no player listings. Selling back to the system still pays 85% (economy-logic).
import { cardReferenceValue, sellValueOrNull } from "../economy/economy-logic.ts";

/** Percent of the price kept by the system on a purchase (owner decision: none). */
export const MARKET_FEE_PERCENT = 0;

/** Price of a card in the market = its reference value. Null when the OVR has no defined value (not for sale). */
export function marketPrice(ovr: number): number | null {
  return sellValueOrNull(ovr) === null ? null : cardReferenceValue(ovr);
}

export function parseBuyInput(body: Record<string, unknown> | null): string | null {
  const id = body?.cardId;
  return typeof id === "string" && id.length > 0 && id.length <= 200 ? id : null;
}

const PRICED_OVRS: readonly number[] = [...Array.from({ length: 95 }, (_, i) => i + 1), 99];

/** Every OVR that has a market price inside [min, max] (null = no limit). The price only depends on OVR. */
export function ovrsInPriceRange(min: number | null, max: number | null): number[] {
  return PRICED_OVRS.filter((ovr) => {
    const price = marketPrice(ovr) as number;
    return (min === null || price >= min) && (max === null || price <= max);
  });
}
