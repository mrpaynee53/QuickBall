// Pure pack rules (GAME_DESIGN.md section 3, "Packs"). No database, no framework imports.
// Prices are fixed reference prices: recalculate them if a pool or the card values change.

import { CARD_CATEGORIES, POOL_BY_CATEGORY, type CardCategoryValue } from "../cards/cards-csv.ts";

export const PACK_TYPES = ["GOLD", "SPECIAL", "ICONS"] as const;
export type PackTypeValue = (typeof PACK_TYPES)[number];

export type PackDefinition = {
  id: PackTypeValue;
  name: string;
  price: number;
  /** Short text shown on the Packs page. */
  description: string;
  /** Card categories the pack draws from; every card in them has the same probability. */
  categories: readonly CardCategoryValue[];
};

const SPECIAL_CATEGORIES = CARD_CATEGORIES.filter((c) => POOL_BY_CATEGORY[c] === "SPECIAL");

export const PACKS: Readonly<Record<PackTypeValue, PackDefinition>> = {
  GOLD: {
    id: "GOLD",
    name: "Gold Pack",
    price: 27_000,
    description: "Gold kartlar (75 ve üzeri OVR) arasından 1 kart.",
    categories: ["GOLD"],
  },
  SPECIAL: {
    id: "SPECIAL",
    name: "Special Pack",
    price: 280_000,
    description: "Winter Wildcards, Ultimate Scream, Hall of FUT, Hero, TOTW, UCL ve Thunderstruck serilerinden 1 özel kart.",
    categories: SPECIAL_CATEGORIES,
  },
  ICONS: {
    id: "ICONS",
    name: "Icons Pack",
    price: 550_000,
    description: "Yalnızca Icon kartlarından 1 kart. Hero çıkmaz.",
    categories: ["ICON"],
  },
};

export function parsePackType(input: unknown): PackTypeValue | null {
  return typeof input === "string" && (PACK_TYPES as readonly string[]).includes(input) ? (input as PackTypeValue) : null;
}

/** The client sends one random key per click so a repeated request returns the same opening. */
export function parseIdempotencyKey(input: unknown): string | null {
  return typeof input === "string" && /^[A-Za-z0-9-]{8,64}$/.test(input) ? input : null;
}
