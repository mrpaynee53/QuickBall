import { cardPower } from "../cards/card-attributes.ts";

// Include complete rating groups, even when a group spans several pages.
export function ratingWindow(groups: { ovr: number; _count: { _all: number } }[], page: number, size: number) {
  const total = groups.reduce((sum, g) => sum + g._count._all, 0);
  const pageCount = Math.max(1, Math.ceil(total / size));
  page = Math.min(page, pageCount);
  const start = (page - 1) * size;
  let offset = 0;
  let skip = 0;
  const ratings: number[] = [];
  for (const group of groups) {
    if (offset >= start + size) break;
    offset += group._count._all;
    if (offset <= start) skip = offset;
    else ratings.push(group.ovr);
  }
  return { total, page, pageCount, ratings, localStart: start - skip };
}

// Stable sort preserves the database's name/id order when both scores tie.
export function rankedIds(cards: { id: string; ovr: number; positions: readonly string[] }[], start: number, size: number) {
  return cards.map(card => ({ ...card, power: cardPower(card).power }))
    .sort((a, b) => b.ovr - a.ovr || b.power - a.power)
    .slice(start, start + size).map(card => card.id);
}
