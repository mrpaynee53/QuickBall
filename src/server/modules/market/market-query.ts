// Pure parsing of the Market page filters (URL query string). No database, no framework imports.
// Search, card type, position, country, club and OVR range come from the collection parser;
// the league and the price range are added here.
import { hasActiveFilters, parseCollectionQuery, toQueryString, type CollectionFilters, type RawParams } from "../inventory/collection-query.ts";
import { isLeagueId, leagueOfClub, type LeagueId } from "../cards/club-leagues.ts";

export type MarketFilters = CollectionFilters & { league: LeagueId | null; priceMin: number | null; priceMax: number | null };

function first(value: string | string[] | undefined): string {
  return (Array.isArray(value) ? value[0] : value) ?? "";
}

/** "100000" or "100.000" -> 100000. Anything else is ignored. */
function priceOrNull(value: string): number | null {
  const t = value.trim().replace(/[.\s]/g, "");
  return /^\d{1,9}$/.test(t) ? Number(t) : null;
}

export function parseMarketQuery(params: RawParams): MarketFilters {
  let priceMin = priceOrNull(first(params.priceMin));
  let priceMax = priceOrNull(first(params.priceMax));
  if (priceMin !== null && priceMax !== null && priceMin > priceMax) [priceMin, priceMax] = [priceMax, priceMin];
  const base = parseCollectionQuery(params);
  const asked = first(params.league);
  // A club always decides its own league, so the two filters can never disagree.
  const league: LeagueId | null = base.club ? leagueOfClub(base.club) : isLeagueId(asked) ? asked : null;
  return { ...base, league, priceMin, priceMax };
}

export function hasActiveMarketFilters(f: MarketFilters): boolean {
  return hasActiveFilters(f) || f.league !== null || f.priceMin !== null || f.priceMax !== null;
}

/** Query string for a link to another page, keeping the active filters. Page 1 is left out. */
export function marketQueryString(f: MarketFilters, page: number): string {
  const base = toQueryString(f, page);
  const sp = new URLSearchParams(base.startsWith("?") ? base.slice(1) : base);
  if (f.league !== null) sp.set("league", f.league);
  if (f.priceMin !== null) sp.set("priceMin", String(f.priceMin));
  if (f.priceMax !== null) sp.set("priceMax", String(f.priceMax));
  const s = sp.toString();
  return s ? `?${s}` : "";
}
