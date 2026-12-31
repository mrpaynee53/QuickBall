import type { QuickballCardData } from "../components/cards/card-types.ts";

// Edition IDs keep Winter art and Special eligibility independent of Icon links.
// Empty club and league fields also occur on Heroes and ordinary Winter cards.
const winterIcons = new Set([
  "winter_121457", "winter_121498", // Maradona
  "winter_121459", // Maldini
  "winter_121461", // Iniesta
  "winter_121468", "winter_121504", // Jairzinho
  "winter_121471", "winter_121503", // Thuram
  "winter_121590", "winter_121654", // Pelé
  "winter_121593", // Beckenbauer
  "winter_121595", "winter_121635", // Eusébio
  "winter_121597", // Gullit
  "winter_121605", "winter_121649", // Casillas
  "winter_121610", "winter_121632", // Ribéry
]);

export function isIconCard(card: Pick<QuickballCardData, "card_category" | "card_key">): boolean {
  return card.card_category === "ICON" ||
    (card.card_category === "WINTER" && winterIcons.has(card.card_key));
}
