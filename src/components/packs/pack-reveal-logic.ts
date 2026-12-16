// Which pulls get the long "walkout" reveal. Visual only: the server has already decided the card.
export type RevealTheme = "gold" | "special" | "icons";

export function revealFor(category: string, ovr: number): { theme: RevealTheme; big: boolean } {
  if (category === "ICON") return { theme: "icons", big: ovr >= 90 };
  if (category === "GOLD") return { theme: "gold", big: ovr >= 85 };
  return { theme: "special", big: ovr >= 89 };
}
