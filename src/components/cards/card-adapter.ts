// Maps a Card record (the shape of the Card table row) to the display data PlayerCard needs.
// Pure function: no game logic, no database, no React.

import type { CardCategory, QuickballCardData } from "./card-types.ts";
import { leagueForClub, leagueName } from "./club-leagues.ts";

/** The fields of a Card row that the display layer reads. */
export type CardLike = {
  id: string;
  playerName: string;
  category: CardCategory;
  isHolo: boolean;
  ovr: number;
  baseOvr?: number;
  /** Primary position first. */
  positions: readonly string[];
  learned?: readonly string[];
  country?: string | null;
  club?: string | null;
  league?: string | null;
  /** Custom card image (Card.imageUrl). */
  imageUrl?: string | null;
};

const KNOWN: ReadonlySet<string> = new Set<CardCategory>([
  "BRONZE", "SILVER", "GOLD", "TOTW", "THUNDERSTRUCK", "UCL", "HERO", "ICON", "WINTER", "SCREAM", "HALL", "UNLEASHED",
]);

/** Only same-site paths ("/cards/x.png") and https URLs are accepted as an image source. */
export function safeImageUrl(url: string | null | undefined): string | null {
  if (typeof url !== "string") return null;
  const u = url.trim();
  if (u.startsWith("/") && !u.startsWith("//")) return u;
  if (/^https:\/\/\S+$/.test(u)) return u;
  return null;
}

/** Placeholders the data uses for "not known". */
const NOT_KNOWN: ReadonlySet<string> = new Set(["UNKNOWN", "UNLISTED"]);

/** Empty text, placeholders, or text that just repeats the category (Icons have club/league "ICON"), is not shown. */
function textOrNull(value: string | null | undefined, category: CardCategory): string | null {
  const t = typeof value === "string" ? value.trim() : "";
  if (!t || NOT_KNOWN.has(t.toUpperCase()) || t.toUpperCase() === category) return null;
  return t;
}

export function toCardViewData(card: CardLike): QuickballCardData {
  const category: CardCategory = KNOWN.has(card.category) ? card.category : "BRONZE";
  const club = textOrNull(card.club, category);
  const league = textOrNull(card.league, category);
  return {
    card_key: card.id,
    player_name: card.playerName,
    card_category: category,
    is_holo: card.isHolo,
    ovr: card.ovr,
    positions_raw: card.positions.join(" "),
    ...(card.learned ? { active_positions: card.learned } : {}),
    country: textOrNull(card.country, category),
    club,
    // The league in the data wins; when it is empty, the club's league fills in (club-leagues.ts).
    league: league ? leagueName(league) : leagueForClub(club),
    avatar_url: safeImageUrl(card.imageUrl),
  };
}
