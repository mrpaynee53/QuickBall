// Shirt pattern per club (names as in club-emblems.ts). Clubs not listed wear a plain shirt.
export type KitPattern = "plain" | "stripes" | "halves" | "hoops" | "sash";

const PATTERNS: Record<Exclude<KitPattern, "plain">, string[]> = {
  stripes: [
    "Beşiktaş", "Fenerbahçe", "Trabzonspor", "Brentford", "Brighton", "Brighton & Hove Albion",
    "Crystal Palace", "Newcastle Utd", "Newcastle United", "Sunderland", "AFC Bournemouth",
    "Atlético de Madrid", "Atlético Madrid", "Athletic Club", "Real Sociedad", "Real Betis",
    "CA Osasuna", "Osasuna", "RC Deportivo", "Levante UD", "Juventus", "Milano FC", "AC Milan",
    "Lombardia FC", "Inter", "Bergamo Calcio", "Atalanta", "Udinese", "Sassuolo", "OGC Nice",
  ],
  halves: ["Galatasaray", "FC Barcelona", "Genoa", "Bologna", "Cagliari", "FC Augsburg"],
  hoops: ["R. Racing Club", "Kocaelispor", "FC Lorient"],
  sash: ["ICON", "Rayo Vallecano", "Göztepe", "Gençlerbirliği"],
};

export function kitPattern(club: string): KitPattern {
  const hit = Object.entries(PATTERNS).find(([, clubs]) => clubs.includes(club.trim()));
  return hit ? (hit[0] as KitPattern) : "plain";
}
