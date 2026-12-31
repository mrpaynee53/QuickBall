import { isIconCard } from "./icon-card.ts";
// Chemistry, modelled on FIFA 22 (no manager). Pure functions, used by the team screen and later by matches.
import type { QuickballCardData } from "../components/cards/card-types";

export type ChemSlot = { index: number; x: number; y: number; entry: { card: QuickballCardData; fit: "exact" | "close" | "wrong" | null } | null };
/** 0 red, 1 yellow, 2 green; null while one end is empty. */
export type ChemLink = { a: ChemSlot; b: ChemSlot; value: 0 | 1 | 2 | null };

// Only these promo editions are Heroes. Other cards in the series use normal links.
const heroEditions = new Set([
  "scream_120559", "scream_120457", "scream_120460", "scream_120470", "scream_120471", "scream_120566",
  "winter_121467", "winter_121508", "winter_121477", "winter_121509", "winter_121526", "winter_121485",
  "winter_121620", "winter_121651", "winter_121645", "winter_121646", "winter_121636",
]);

function isHero(card: QuickballCardData): boolean {
  return card.card_category === "HERO" || heroEditions.has(card.card_key);
}

export function linkValue(a: QuickballCardData, b: QuickballCardData): 0 | 1 | 2 {
  const same = (x?: string | null, y?: string | null) => Boolean(x) && x === y;
  const nation = same(a.country, b.country);
  const icons = Number(isIconCard(a)) + Number(isIconCard(b));
  // Icons count as one team with each other; with anyone else they link at least yellow.
  if (icons === 2) return 2;
  if (icons === 1) return nation ? 2 : 1;
  const league = same(a.league, b.league);
  if (same(a.club, b.club) || (league && (nation || isHero(a) || isHero(b)))) return 2;
  return nation || league ? 1 : 0;
}

/** Neighbouring slots: two slots are linked when no third one lies inside the circle between them. */
function neighbours(slots: readonly ChemSlot[]): [ChemSlot, ChemSlot][] {
  const at = (s: ChemSlot) => [s.x, s.y * 1.47] as const; // the pitch is taller than wide
  const dist = (a: ChemSlot, b: ChemSlot) => (at(a)[0] - at(b)[0]) ** 2 + (at(a)[1] - at(b)[1]) ** 2;
  const out: [ChemSlot, ChemSlot][] = [];
  slots.forEach((a, i) => {
    for (const b of slots.slice(i + 1)) {
      const d = dist(a, b);
      if (!slots.some((c) => c !== a && c !== b && dist(a, c) + dist(b, c) <= d)) out.push([a, b]);
    }
  });
  return out;
}

/** Up to 6 points from the average link: all yellow is only a little behind all green. */
function linkPoints(average: number): number {
  return average <= 1 ? average * 4.6 : 4.6 + (average - 1) * 1.4;
}

export function teamChemistry(starters: readonly ChemSlot[]): { total: number; links: ChemLink[]; players: Record<number, number> } {
  const players: Record<number, number> = {};
  const links: ChemLink[] = neighbours(starters).map(([a, b]) => ({ a, b, value: a.entry && b.entry ? linkValue(a.entry.card, b.entry.card) : null }));
  let sum = 0;
  for (const s of starters) {
    if (!s.entry) continue;
    const own = links.filter((l) => l.a === s || l.b === s);
    const average = own.length ? own.reduce((n, l) => n + (l.value ?? 0), 0) / own.length : 0;
    const position = s.entry.fit === "exact" ? 4 : s.entry.fit === "close" ? 2 : 0;
    players[s.index] = Math.round(position + linkPoints(average));
    sum += position + linkPoints(average);
  }
  return { total: Math.min(100, Math.round(sum)), links, players };
}
