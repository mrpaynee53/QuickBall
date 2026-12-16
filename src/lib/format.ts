/** 100000 -> "100.000" (Turkish grouping). Display only. */
export function formatCoins(amount: number): string {
  return amount.toLocaleString("tr-TR");
}
