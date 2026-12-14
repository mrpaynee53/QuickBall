// Pure parsing of the Collection page filters (URL query string). No database, no framework
// imports, so it can be unit-tested with node:test. Unknown or malformed values are ignored.

import { CARD_CATEGORIES, POSITIONS, type CardCategoryValue } from "../cards/cards-csv.ts";

export const PAGE_SIZE = 24;
export const COLLECTION_CATEGORIES = CARD_CATEGORIES;
export const COLLECTION_POSITIONS: readonly string[] = [...POSITIONS];

export type RawParams = Record<string, string | string[] | undefined>;

export type CollectionFilters = {
  /** Normalised search text (lowercase, no accents). Empty = no search. */
  q: string;
  category: CardCategoryValue | null;
  position: string | null;
  country: string | null;
  club: string | null;
  ovrMin: number | null;
  ovrMax: number | null;
  page: number;
};

function first(value: string | string[] | undefined): string {
  return (Array.isArray(value) ? value[0] : value) ?? "";
}

/** Same idea as Card.normName: lowercase, accents removed, spaces collapsed. */
export function normalizeSearch(input: string): string {
  return input
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 40);
}

function textOrNull(value: string): string | null {
  const t = value.trim();
  return t && t.length <= 80 ? t : null;
}

function ovrOrNull(value: string): number | null {
  if (!/^\d{1,2}$/.test(value.trim())) return null;
  const n = Number(value);
  return n >= 1 && n <= 99 ? n : null;
}

export function parseCollectionQuery(params: RawParams): CollectionFilters {
  const category = first(params.category).toUpperCase();
  const position = first(params.position).toUpperCase();
  let ovrMin = ovrOrNull(first(params.ovrMin));
  let ovrMax = ovrOrNull(first(params.ovrMax));
  if (ovrMin !== null && ovrMax !== null && ovrMin > ovrMax) [ovrMin, ovrMax] = [ovrMax, ovrMin];
  const pageRaw = first(params.page).trim();
  const page = /^\d{1,6}$/.test(pageRaw) && Number(pageRaw) >= 1 ? Number(pageRaw) : 1;

  return {
    q: normalizeSearch(first(params.q)),
    category: (CARD_CATEGORIES as readonly string[]).includes(category) ? (category as CardCategoryValue) : null,
    position: POSITIONS.has(position) ? position : null,
    country: textOrNull(first(params.country)),
    club: textOrNull(first(params.club)),
    ovrMin,
    ovrMax,
    page,
  };
}

export function hasActiveFilters(f: CollectionFilters): boolean {
  return Boolean(f.q || f.category || f.position || f.country || f.club || f.ovrMin !== null || f.ovrMax !== null);
}

/** Query string for a link to another page, keeping the active filters. Page 1 is left out. */
export function toQueryString(f: CollectionFilters, page: number): string {
  const sp = new URLSearchParams();
  if (f.q) sp.set("q", f.q);
  if (f.category) sp.set("category", f.category);
  if (f.position) sp.set("position", f.position);
  if (f.country) sp.set("country", f.country);
  if (f.club) sp.set("club", f.club);
  if (f.ovrMin !== null) sp.set("ovrMin", String(f.ovrMin));
  if (f.ovrMax !== null) sp.set("ovrMax", String(f.ovrMax));
  if (page > 1) sp.set("page", String(page));
  const s = sp.toString();
  return s ? `?${s}` : "";
}
