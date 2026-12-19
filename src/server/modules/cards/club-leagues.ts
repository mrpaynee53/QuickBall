// Which league a club plays in. Pure data + pure functions: no database, no framework imports.
// The card file has a league column that is empty on most cards, so the league is worked out from the club name.
// The club lists below are the clubs the game already knows (src/components/cards/club-emblems.ts), with the
// spellings that appear in the card data. A club that is not listed here falls under "Diğer ligler".
// To add a club: put its exact name in the right list. Nothing else needs to change.

export type LeagueId = "super-lig" | "premier-league" | "laliga" | "serie-a" | "ligue-1" | "bundesliga" | "icon" | "other";

export const LEAGUE_NAMES: Record<LeagueId, string> = {
  "super-lig": "Süper Lig",
  "premier-league": "Premier League",
  laliga: "LaLiga",
  "serie-a": "Serie A",
  "ligue-1": "Ligue 1",
  bundesliga: "Bundesliga",
  icon: "Icon",
  other: "Diğer ligler",
};

/** Order of the dropdown. */
export const LEAGUE_ORDER: readonly LeagueId[] = ["super-lig", "premier-league", "laliga", "serie-a", "ligue-1", "bundesliga", "icon", "other"];

const CLUBS: Record<Exclude<LeagueId, "other">, readonly string[]> = {
  "super-lig": [
    "Beşiktaş", "Galatasaray", "Fenerbahçe", "Trabzonspor", "Başakşehir", "Samsunspor", "Göztepe", "Konyaspor",
    "Çaykur Rizespor", "Kasımpaşa", "Alanyaspor", "Gaziantep", "Gençlerbirliği", "Erzurumspor Futbol Kulübü",
    "Çorum Futbol Kulübü", "Kocaelispor", "Eyüpspor", "Amed",
  ],
  "premier-league": [
    "Arsenal", "Aston Villa", "AFC Bournemouth", "Brentford", "Brighton", "Brighton & Hove Albion", "Chelsea",
    "Coventry City", "Crystal Palace", "Everton", "Fulham", "Hull City", "Ipswich", "Ipswich Town", "Leeds United",
    "Liverpool", "Manchester City", "Man Utd", "Manchester United", "Newcastle Utd", "Newcastle United",
    "Nott'm Forest", "Nottingham Forest", "Sunderland", "Spurs", "Tottenham Hotspur",
  ],
  laliga: [
    "Real Madrid", "FC Barcelona", "Atlético de Madrid", "Atlético Madrid", "Athletic Club", "Real Sociedad",
    "Real Betis", "Sevilla FC", "Valencia CF", "Villarreal CF", "RC Celta", "Celta Vigo", "CA Osasuna", "Osasuna",
    "Getafe CF", "RCD Espanyol", "D. Alavés", "Alavés", "Deportivo Alavés", "Rayo Vallecano", "Elche CF",
    "Levante UD", "Málaga CF", "RC Deportivo", "R. Racing Club",
  ],
  "serie-a": [
    "Bergamo Calcio", "Atalanta", "Bologna", "Cagliari", "Como", "Como 1907", "Fiorentina", "Frosinone", "Genoa",
    "Lombardia FC", "Inter", "Juventus", "Latium", "Lazio", "Lecce", "Milano FC", "AC Milan", "Monza",
    "SSC Napoli", "Napoli", "Parma", "AS Roma", "Sassuolo", "Torino", "Torino FC", "Udinese", "Venezia",
  ],
  "ligue-1": [
    "Angers SCO", "AJ Auxerre", "Stade Brestois 29", "Havre AC", "RC Lens", "LOSC Lille", "FC Lorient", "OL",
    "Olympique Lyonnais", "OM", "Olympique de Marseille", "AS Monaco", "OGC Nice", "Paris FC", "Paris SG",
    "Stade Rennais FC", "Stade Rennais", "RC Strasbourg", "Strasbourg", "Toulouse FC", "ESTAC Troyes", "Le Mans FC",
  ],
  bundesliga: [
    "FC Bayern München", "Borussia Dortmund", "RB Leipzig", "Leverkusen", "Bayer 04 Leverkusen", "Frankfurt",
    "Eintracht Frankfurt", "SC Freiburg", "1. FSV Mainz 05", "TSG Hoffenheim", "VfB Stuttgart", "M'gladbach",
    "SV Werder Bremen", "FC Augsburg", "Union Berlin", "1. FC Union Berlin", "1. FC Köln", "Hamburger SV",
    "FC Schalke 04", "SV Elversberg", "SC Paderborn 07",
  ],
  // Icon cards have no club: the data uses "ICON" as the club.
  icon: ["ICON"],
};

const LEAGUE_BY_CLUB = new Map<string, LeagueId>();
for (const [league, clubs] of Object.entries(CLUBS) as [Exclude<LeagueId, "other">, readonly string[]][]) {
  for (const club of clubs) LEAGUE_BY_CLUB.set(club, league);
}

/** Every club that has a league (used to find the clubs that fall under "Diğer ligler"). */
export const KNOWN_CLUBS: readonly string[] = [...LEAGUE_BY_CLUB.keys()];

export function isLeagueId(value: unknown): value is LeagueId {
  return typeof value === "string" && (LEAGUE_ORDER as readonly string[]).includes(value);
}

/** League of a club name; "other" for a club that is not listed, null when there is no club. */
export function leagueOfClub(club: string | null | undefined): LeagueId | null {
  const name = club?.trim();
  if (!name) return null;
  return LEAGUE_BY_CLUB.get(name) ?? "other";
}

/** Names of the listed clubs of one league ("other" has no fixed list). */
export function clubsOfLeague(league: Exclude<LeagueId, "other">): readonly string[] {
  return CLUBS[league];
}

const NOT_A_CLUB: ReadonlySet<string> = new Set(["UNKNOWN", "UNLISTED"]);

/** Splits the club names found in the data into league groups (sorted A-Z, Turkish order). Empty groups are kept. */
export function groupClubsByLeague(clubNames: readonly string[]): Record<LeagueId, string[]> {
  const out = Object.fromEntries(LEAGUE_ORDER.map((l) => [l, [] as string[]])) as Record<LeagueId, string[]>;
  for (const raw of new Set(clubNames)) {
    const name = raw.trim();
    if (!name || NOT_A_CLUB.has(name.toUpperCase())) continue;
    out[leagueOfClub(name) ?? "other"].push(name);
  }
  for (const l of LEAGUE_ORDER) out[l].sort((a, b) => a.localeCompare(b, "tr"));
  return out;
}
