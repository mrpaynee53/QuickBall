export const START = Date.parse("2027-01-01T00:00:00+03:00");
export const END = Date.parse("2027-01-02T00:00:00+03:00");
export const GIFT_SOURCE = "new-year:2027:";
export const GIFT_PACKS = ["GOLD", "SPECIAL", "ICONS"] as const;

export function giftRows(userId: string, now: number) {
  if (!(now >= START && now < END)) return [];
  return GIFT_PACKS.map(pack => ({ userId, pack, source: GIFT_SOURCE + pack }));
}
