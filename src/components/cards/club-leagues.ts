// Club -> league, for cards whose league is empty in the card file (the file only has the
// placeholder "League" on most cards). Pure data, no imports: unit-tested with node:test.
// To add a club: put its name (as written in the card data) in the right list. Unlisted clubs
// simply get no league, exactly as before.

export type LeagueName = "Süper Lig" | "Premier League" | "LaLiga" | "Serie A" | "Ligue 1" | "Bundesliga";

const CLUBS: Record<LeagueName, string[]> = {
  "Süper Lig": [
    "Beşiktaş", "Galatasaray", "Fenerbahçe", "Trabzonspor", "Başakşehir", "Samsunspor", "Göztepe",
    "Konyaspor", "Çaykur Rizespor", "Kasımpaşa", "Alanyaspor", "Gaziantep", "Gençlerbirliği",
    "Erzurumspor Futbol Kulübü", "Çorum Futbol Kulübü", "Kocaelispor", "Eyüpspor", "Amed",
  ],
  "Premier League": [
    "Arsenal", "Aston Villa", "AFC Bournemouth", "Brentford", "Brighton", "Brighton & Hove Albion",
    "Chelsea", "Coventry City", "Crystal Palace", "Everton", "Fulham", "Hull City", "Ipswich",
    "Ipswich Town", "Leeds United", "Liverpool", "Manchester City", "Man Utd", "Manchester United",
    "Newcastle Utd", "Newcastle United", "Nott'm Forest", "Nottingham Forest", "Sunderland",
    "Spurs", "Tottenham Hotspur", "West Ham", "West Ham United",
  ],
  LaLiga: [
    "Real Madrid", "FC Barcelona", "Atlético de Madrid", "Atlético Madrid", "Athletic Club",
    "Real Sociedad", "Real Betis", "Sevilla FC", "Valencia CF", "Villarreal CF", "RC Celta",
    "Celta Vigo", "CA Osasuna", "Osasuna", "Getafe CF", "RCD Espanyol", "D. Alavés", "Alavés",
    "Deportivo Alavés", "Rayo Vallecano", "Elche CF", "Levante UD", "Málaga CF", "RC Deportivo",
    "R. Racing Club",
  ],
  "Serie A": [
    "Bergamo Calcio", "Atalanta", "Bologna", "Cagliari", "Como", "Como 1907", "Fiorentina",
    "Frosinone", "Genoa", "Lombardia FC", "Inter", "Juventus", "Latium", "Lazio", "Lecce",
    "Milano FC", "AC Milan", "Monza", "SSC Napoli", "Napoli", "Parma", "AS Roma", "Sassuolo",
    "Torino", "Torino FC", "Udinese", "Venezia",
  ],
  "Ligue 1": [
    "Angers SCO", "AJ Auxerre", "Stade Brestois 29", "Havre AC", "RC Lens", "LOSC Lille",
    "FC Lorient", "OL", "Olympique Lyonnais", "OM", "Olympique de Marseille", "AS Monaco",
    "OGC Nice", "Paris FC", "Paris SG", "Stade Rennais FC", "Stade Rennais", "RC Strasbourg",
    "Strasbourg", "Toulouse FC", "ESTAC Troyes", "Le Mans FC",
  ],
  Bundesliga: [
    "FC Bayern München", "Borussia Dortmund", "RB Leipzig", "Leverkusen", "Bayer 04 Leverkusen",
    "Frankfurt", "Eintracht Frankfurt", "SC Freiburg", "1. FSV Mainz 05", "TSG Hoffenheim",
    "VfB Stuttgart", "M'gladbach", "SV Werder Bremen", "FC Augsburg", "Union Berlin",
    "1. FC Union Berlin", "1. FC Köln", "Hamburger SV", "FC Schalke 04", "SV Elversberg",
    "SC Paderborn 07",
  ],
};

/** Lowercase, accent-free, single spaces: "Beşiktaş" and "besiktas" are the same key. */
function key(name: string): string {
  return name.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/\s+/g, " ").trim();
}

const BY_CLUB = new Map<string, LeagueName>();
for (const [league, clubs] of Object.entries(CLUBS) as [LeagueName, string[]][]) {
  for (const club of clubs) BY_CLUB.set(key(club), league);
}

/** The league of a club, or null when the club is unknown (or empty). */
export function leagueForClub(club: string | null | undefined): LeagueName | null {
  if (typeof club !== "string" || !club.trim()) return null;
  return BY_CLUB.get(key(club)) ?? null;
}

/** Sponsor spellings in the card file that mean a league we already name differently. */
const ALIASES: Record<string, LeagueName> = {
  "trendyol super lig": "Süper Lig",
  "laliga ea sports": "LaLiga",
  "serie a enilive": "Serie A",
  "ligue 1 mcdonald's": "Ligue 1",
};

/** One name per league, so the same league is shown once and links in chemistry. Other names stay as they are. */
export function leagueName(league: string): string {
  return ALIASES[key(league)] ?? league;
}
