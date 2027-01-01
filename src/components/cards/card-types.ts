// Display-only card types. No React, no server imports: safe for tests and for any screen.

export type CardCategory =
  | "BRONZE"
  | "SILVER"
  | "GOLD"
  | "TOTW"
  | "THUNDERSTRUCK"
  | "UCL"
  | "HERO"
  | "ICON"
  | "WINTER"
  | "SCREAM"
  | "HALL"
  | "UNLEASHED";

export interface QuickballCardData {
  card_key: string;
  player_name: string;
  card_category: CardCategory;
  is_holo: boolean;
  ovr: number;
  /** Six two-digit fields for this copy, prefixed with K for keeper fields. */
  attributes?: string;
  power?: number;
  estimated?: boolean;
  positions_raw: string;
  /** Display only: the position the card is playing in, shown as its main one. */
  shown_position?: string;
  /** Side positions activated or trained by the owner. */
  active_positions?: readonly string[];
  /** Not in any imported file yet (GAME_DESIGN.md section 14). Hidden on the card when empty. */
  country?: string | null;
  club?: string | null;
  league?: string | null;
  avatar_url?: string | null;
}

/** Match the card face when displaying power in auxiliary panels. */
export function powerText(card: QuickballCardData) {
  const keeper = card.attributes?.startsWith("K") || card.positions_raw.split(" ")[0] === "GK";
  return String(card.power ?? "–") + (card.estimated && !keeper ? " (tahmini)" : "");
}
