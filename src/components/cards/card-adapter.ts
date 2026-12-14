// Maps a card record (the shape of ParsedCard / the future Card table row) to the
// display data PlayerCard needs. Pure function: no game logic, no database, no React.

import type { CardCategory, QuickballCardData } from "./card-types.ts";

/** Same values as CardType in src/server/modules/cards/csv-import.ts. */
type CardTypeKey = "bronze" | "silver" | "gold" | "icon" | "totw" | "ucl" | "thunderstruck";

/** The fields of a card record that the display layer reads. */
export type CardLike = {
  id: string;
  name: string;
  ovr: number;
  positions: readonly string[];
  cardType: CardTypeKey;
  isHolo: boolean;
  country?: string | null;
  club?: string | null;
  league?: string | null;
  /** Custom card image. The column name is decided with the Phase 2 schema. */
  avatarUrl?: string | null;
};

const CATEGORY_BY_TYPE: Record<CardTypeKey, CardCategory> = {
  bronze: "BRONZE",
  silver: "SILVER",
  gold: "GOLD",
  icon: "ICON",
  totw: "TOTW",
  ucl: "UCL",
  thunderstruck: "THUNDERSTRUCK",
};

/** Only same-site paths ("/cards/x.png") and https URLs are accepted as an image source. */
export function safeImageUrl(url: string | null | undefined): string | null {
  if (typeof url !== "string") return null;
  const u = url.trim();
  if (u.startsWith("/") && !u.startsWith("//")) return u;
  if (/^https:\/\/\S+$/.test(u)) return u;
  return null;
}

export function toCardViewData(card: CardLike): QuickballCardData {
  return {
    card_key: card.id,
    player_name: card.name,
    card_category: CATEGORY_BY_TYPE[card.cardType] ?? "BRONZE",
    is_holo: card.isHolo,
    ovr: card.ovr,
    positions_raw: card.positions.join(" "),
    country: card.country ?? null,
    club: card.club ?? null,
    league: card.league ?? null,
    avatar_url: safeImageUrl(card.avatarUrl),
  };
}
