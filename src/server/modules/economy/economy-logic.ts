// Pure economy rules (GAME_DESIGN.md section 9). No database, no framework imports:
// unit-tested with node:test. The numbers below are copied from the design document;
// change them only when the design document changes.

/** Every new player starts with this many coins (GAME_DESIGN.md section 9, "Starting balance"). */
export const STARTING_BALANCE = 100_000;

/** A sold card pays this percent of its reference value (GAME_DESIGN.md section 9, "Selling"). */
export const SELL_PERCENT = 85;

/** Reference value by OVR for 71 and above. 70 and below is always 1,000. */
const VALUE_FROM_71: Readonly<Record<number, number>> = {
  71: 1_500,
  72: 2_000,
  73: 2_500,
  74: 3_000,
  75: 4_000,
  76: 5_700,
  77: 8_200,
  78: 11_700,
  79: 16_700,
  80: 25_000,
  81: 32_000,
  82: 42_000,
  83: 55_000,
  84: 72_000,
  85: 100_000,
  86: 140_000,
  87: 200_000,
  88: 290_000,
  89: 420_000,
  90: 600_000,
  91: 900_000,
  92: 1_350_000,
  93: 2_000_000,
  94: 3_000_000,
  95: 4_500_000,
  99: 10_000_000, // owner decision
};

export const MAX_VALUED_OVR = 95;
const FLOOR_VALUE = 1_000;

/**
 * Reference value of a card. Depends only on OVR; card type adds nothing.
 * Throws for an OVR outside 1-95 instead of guessing a value: the design table stops at 95
 * ("No card above 95 OVR exists in the current pool"), so a higher card needs a design decision.
 */
export function cardReferenceValue(ovr: number): number {
  if (!Number.isInteger(ovr) || ovr < 1 || (ovr > MAX_VALUED_OVR && ovr !== 99)) {
    throw new RangeError(`No reference value defined for OVR ${ovr}`);
  }
  if (ovr <= 70) return FLOOR_VALUE;
  return VALUE_FROM_71[ovr];
}

/** What the player receives when selling a card to the system: 85% of the reference value, rounded down. */
export function cardSellValue(ovr: number): number {
  return Math.floor((cardReferenceValue(ovr) * SELL_PERCENT) / 100);
}

/** Same as cardSellValue, but null instead of an error for an OVR without a defined value (display code). */
export function sellValueOrNull(ovr: number): number | null {
  return Number.isInteger(ovr) && ovr >= 1 && (ovr <= MAX_VALUED_OVR || ovr === 99) ? cardSellValue(ovr) : null;
}
