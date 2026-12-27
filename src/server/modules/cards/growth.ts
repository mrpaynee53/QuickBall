// Smoothed outfield totals from the December pool. 95 = (509 + 489) / 2.
// Sparse tiers use interpolation so a noisy sample never makes an upgrade weaker.
const anchors = [[1,6],[50,270],[60,323],[70,378],[75,403],[80,434],[85,459],
  [88,470],[90,478],[91,481],[92,483],[93,487],[94,492],[95,499],[99,523]];
export function targetTotal(ovr: number): number {
  for (let i = 1; i < anchors.length; i++) {
    const [r, t] = anchors[i];
    if (ovr <= r) {
      const [prev, value] = anchors[i-1];
      return Math.round(value + (t-value)*(ovr-prev)/(r-prev));
    }
  }
  return 523;
}

export const totalOf = (a: readonly number[]) => a.reduce((s, x) => s+x, 0);

function priorities(pos: string) {
  if (pos === "GK") return [5,4,2,5,1,4];
  if (["ST","CF"].includes(pos)) return [4,6,2,4,1,3];
  if (["RW","LW","RM","LM"].includes(pos)) return [5,3,4,5,1,2];
  if (["CB","CDM"].includes(pos)) return [2,1,3,2,6,5];
  if (["LB","RB","LWB","RWB"].includes(pos)) return [5,1,3,2,5,4];
  return [2,3,5,5,2,3];
}

// Recompute from the original six each time. Buying +3 in one go or three
// separate steps is identical. Never take points away from a strong card.
export function grow(base: readonly number[], position: string, original: number, levels: number, keeperFields = false) {
  const result = [...base];
  const outfieldKeeper = position === "GK" && !keeperFields;
  const weights = outfieldKeeper ? [3,1,4,2,3,4] : priorities(position);
  const start = totalOf(base);
  // Standard keepers have outfield fields on a different scale. Give
  // them the tier increment without closing a fictitious 250-point gap.
  const gap = outfieldKeeper ? 0 : Math.min(24, targetTotal(original) - start);
  for (let level = 1; level <= levels; level++) {
    const ovr = original + level;
    const correction = Math.round(gap * level / 4);
    const gain = targetTotal(ovr) - targetTotal(original) + correction;
    const goal = Math.min(594, Math.max(totalOf(result) + 1, start + gain));
    while (totalOf(result) < goal) {
      let next = -1, best = 0;
      for (let j = 0; j < 6; j++) {
        if (result[j] >= 99) continue;
        const score = weights[j] / (1 + result[j] - base[j]);
        if (score > best) { best = score; next = j; }
      }
      if (next < 0) break;
      result[next]++;
    }
  }
  return result;
}
