// Original QUICKBALL emblems (not real club crests). Keyed by the club names found in the card data.
// To draw a new symbol: add a 48x52 path to SYMBOLS and name it on the club row.

import type { KitPattern } from "./club-kits";

export const SYMBOLS = {
  eagle: "M24 15c2 0 3 1 3 3l-2 1v3c5-2 11-5 17-8-1 5-3 8-6 10h4c-2 4-5 6-8 7h3c-3 3-6 3-10 3l3 8-7-4-7 4 3-8c-4 0-7 0-10-3h3c-3-1-6-3-8-7h4c-3-2-5-5-6-10 6 3 12 6 17 8v-3c0-2 1-4 3-4z",
  lion: "M24 9l4 5 6-2-1 7 6 3-5 5 3 6-7 1-1 7-5-4-5 4-1-7-7-1 3-6-5-5 6-3-1-7 6 2zM18 21l2 9 4 5 4-5 2-9-6 4z",
  bird: "M11 32c4 1 7 0 9-3-1-8 4-13 10-12 3 0 4 2 5 4l6 1-6 3c0 8-6 13-13 12l-9 4 4-7z",
  wave: "M9 20c6-8 11 5 17-1s10-5 13 0c-4-2-7 0-10 3-7 6-12-5-20-2zM9 30c6-8 11 5 17-1s10-5 13 0c-4-2-7 0-10 3-7 6-12-5-20-2z",
  star: "M24 11l4 11h11l-9 7 4 11-10-7-10 7 4-11-9-7h11z",
  cannon: "M11 24l25-8 3 8-22 9zM20 31a7 7 0 1 0 .1 0zM20 35a3 3 0 1 1-.1 0z",
  anchor: "M22 14a3 3 0 1 1 4 0v3h6v3h-6v18c5-1 8-4 9-8l-4 1 7-8 3 10-3-1c-2 8-8 11-14 13-6-2-12-5-14-13l-3 1 3-10 7 8-4-1c1 4 4 7 9 8V20h-6v-3h6z",
  tower: "M13 40V14h5v4h4v-4h4v4h4v-4h5v11l-3 2v13h-5v-7c0-4-6-4-6 0v7z",
  bee: "M24 17c6 0 9 6 9 11s-4 11-9 13c-5-2-9-8-9-13s3-11 9-11zM15 25h18v4H15zM17 34h14v3H17zM19 18C8 8 6 22 15 23zM29 18C40 8 42 22 33 23z",
  tree: "M24 9l10 13h-5l9 11H27v8h-6v-8H10l9-11h-5z",
  ship: "M10 31h28l-5 9H15zM23 11v18H12zM26 15l11 14H26z",
  crown: "M11 36l-2-20 9 8 6-12 6 12 9-8-2 20zM11 38h26v4H11z",
  bat: "M24 22l2-4 2 6c5-7 10-8 15-7-3 3-4 8-3 12-3-2-6-1-7 3-3-3-6-2-9 4-3-6-6-7-9-4-1-4-4-5-7-3 1-4 0-9-3-12 5-1 10 0 15 7l2-6z",
  horns: "M9 14c1 10 7 11 12 11h6c5 0 11-1 12-11 6 9 1 17-8 17l-3 11h-8l-3-11c-9 0-14-8-8-17z",
  sun: "M24 18a9 9 0 1 1-.1 0zM22 8h4v7h-4zM22 39h4v7h-4zM6 25h7v4H6zM35 25h7v4h-7zM10 15l3-3 5 5-3 3zM30 37l3-3 5 5-3 3zM10 39l5-5 3 3-5 5zM30 17l5-5 3 3-5 5z",
  mountain: "M7 39l13-23 6 10 4-6 11 19z",
  leaf: "M37 12c2 18-6 28-19 26l-5 6-2-2 5-6C12 22 22 14 37 12z",
} as const;

export type SymbolName = keyof typeof SYMBOLS;
export type Emblem = { mark?: string; bg: string; fg: string; symbol?: SymbolName; initials: string; kit?: KitPattern };

// name | other spellings | background | foreground | initials | symbol
const ROWS: [string, string[], string, string, string, SymbolName?][] = [
  // Süper Lig
  ["Beşiktaş", ["Besiktas JK"], "#ffffff", "#111111", "BJK", "eagle"],
  ["Galatasaray", ["Galatasaray SK"], "#a90432", "#fdb912", "GS", "lion"],
  ["Fenerbahçe", ["Fenerbahce SK"], "#0a1e50", "#ffed00", "FB", "bird"],
  ["Trabzonspor", [], "#7a1f3d", "#6cc5ea", "TS", "wave"],
  ["Başakşehir", [], "#14284b", "#f47b20", "BŞK"],
  ["Samsunspor", [], "#c8102e", "#ffffff", "SAM", "ship"],
  ["Göztepe", [], "#f4d000", "#b5121b", "GÖZ", "mountain"],
  ["Konyaspor", [], "#00753a", "#ffffff", "KON", "leaf"],
  ["Çaykur Rizespor", [], "#1b7f3b", "#5bc0eb", "RİZ", "leaf"],
  ["Kasımpaşa", [], "#1d3461", "#ffffff", "KAS", "anchor"],
  ["Alanyaspor", [], "#f58220", "#14532d", "ALA", "tower"],
  ["Gaziantep", [], "#b5121b", "#ffffff", "GFK"],
  ["Gençlerbirliği", [], "#c8102e", "#111111", "GB", "star"],
  ["Erzurumspor Futbol Kulübü", [], "#0b4f9c", "#ffffff", "ERZ", "mountain"],
  ["Çorum Futbol Kulübü", [], "#b5121b", "#ffffff", "ÇOR"],
  ["Kocaelispor", [], "#0a7a3f", "#ffffff", "KOC", "anchor"],
  ["Eyüpspor", [], "#5b2a86", "#f4d000", "EYP"],
  ["Amed", [], "#0b6e4f", "#ffffff", "AMD", "tower"],
  ["Shakhtar Donetsk", ["Shakhtar"], "#ff7515", "#121212", "SHA"],
  ["Rangers", ["Rangers FC"], "#073da1", "#fff", "RAN"],
  ["RCD Mallorca", ["Mallorca"], "#cf0929", "#ffba15", "RCD"],
  ["River Plate", ["CA River Plate"], "#fff", "#e31d38", "RIV"],
  ["Club Brugge", ["Club Brugge KV"], "#111", "#007bd1", "CLU"],
  ["Ajax", ["AFC Ajax"], "#fff", "#dc1325", "AJAX"],
  ["PSV", ["PSV Eindhoven"], "#dc1325", "#fff", "PSV"],
  ["FC Porto", ["Porto"], "#1446b8", "#fff", "POR"],
  ["Sporting CP", ["Sporting Lisbon"], "#008041", "#fff", "SCPOR"],
  ["SL Benfica", ["Benfica"], "#df0028", "#fff", "SLB"],
  ["Feyenoord", ["Feyenoord Rotterdam"], "#ee1c25", "#fff", "FEY"],
  ["Celtic", ["Celtic FC"], "#078d51", "#fff", "CELT"],
  // Premier League
  ["West Ham", ["West Ham United"], "#7d1534", "#70cefa", "WHU"],
  ["Arsenal", [], "#c8102e", "#ffffff", "ARS", "cannon"],
  ["Aston Villa", [], "#670e36", "#95bfe5", "AVL", "lion"],
  ["AFC Bournemouth", [], "#b50e12", "#111111", "BOU", "wave"],
  ["Brentford", [], "#d20000", "#ffffff", "BRE", "bee"],
  ["Brighton", ["Brighton & Hove Albion"], "#0057b8", "#ffffff", "BHA", "bird"],
  ["Chelsea", [], "#034694", "#ffffff", "CHE", "lion"],
  ["Coventry City", [], "#7cc7f2", "#14284b", "COV", "tower"],
  ["Crystal Palace", [], "#1b458f", "#e8364f", "CRY", "eagle"],
  ["Everton", [], "#003399", "#ffffff", "EVE", "tower"],
  ["Fulham", [], "#ffffff", "#111111", "FUL"],
  ["Hull City", [], "#f5a12d", "#111111", "HUL"],
  ["Ipswich", ["Ipswich Town"], "#0044a9", "#ffffff", "IPS", "horns"],
  ["Leeds United", [], "#ffffff", "#1d428a", "LEE", "crown"],
  ["Liverpool", [], "#c8102e", "#ffffff", "LIV", "ship"],
  ["Manchester City", [], "#6cabdd", "#1c2c5b", "MCI", "anchor"],
  ["Man Utd", ["Man United", "Manchester United"], "#da291c", "#fbe122", "MUN", "star"],
  ["Newcastle Utd", ["Newcastle United"], "#111111", "#ffffff", "NEW", "tower"],
  ["Nott'm Forest", ["Nottingham Forest"], "#dd0000", "#ffffff", "NFO", "tree"],
  ["Sunderland", [], "#eb172b", "#ffffff", "SUN", "sun"],
  ["Spurs", ["Tottenham", "Tottenham Hotspur"], "#ffffff", "#132257", "TOT", "bird"],
  // LaLiga
  ["Real Madrid", [], "#ffffff", "#c9a227", "RM", "crown"],
  ["FC Barcelona", ["Barcelona"], "#a50044", "#edbb00", "BAR", "star"],
  ["Atlético de Madrid", ["Atletico Madrid", "Atlético Madrid"], "#cb3524", "#ffffff", "ATM", "tree"],
  ["Athletic Club", [], "#ee2523", "#ffffff", "ATH", "lion"],
  ["Real Sociedad", [], "#0067b1", "#ffffff", "RSO", "wave"],
  ["Real Betis", [], "#00954c", "#ffffff", "BET", "crown"],
  ["Sevilla FC", [], "#ffffff", "#d00027", "SEV", "tower"],
  ["Valencia CF", [], "#111111", "#f7a600", "VAL", "bat"],
  ["Villarreal CF", [], "#ffe667", "#005187", "VIL", "sun"],
  ["RC Celta", ["Celta Vigo"], "#8ac3ee", "#c8102e", "CEL", "ship"],
  ["CA Osasuna", ["Osasuna"], "#d91a21", "#0a1e50", "OSA", "horns"],
  ["Getafe CF", [], "#005999", "#ffffff", "GET"],
  ["RCD Espanyol", [], "#007fc8", "#ffffff", "ESP", "star"],
  ["D. Alavés", ["Alavés", "Deportivo Alavés"], "#005bbb", "#ffffff", "ALV", "tower"],
  ["Rayo Vallecano", [], "#ffffff", "#e53027", "RAY"],
  ["Elche CF", [], "#ffffff", "#05642c", "ELC", "leaf"],
  ["Levante UD", [], "#005ca5", "#b4053f", "LEV", "bat"],
  ["Málaga CF", [], "#4aa8e0", "#ffffff", "MAL", "anchor"],
  ["RC Deportivo", [], "#1a5dab", "#ffffff", "DEP", "tower"],
  ["R. Racing Club", [], "#0f7a3a", "#ffffff", "RAC", "anchor"],
  // Serie A
  ["Bergamo Calcio", ["Atalanta"], "#1e71b8", "#111111", "BER", "mountain"],
  ["Bologna", [], "#1a2f48", "#c8102e", "BOL", "tower"],
  ["Cagliari", [], "#a6192e", "#ffffff", "CAG", "ship"],
  ["Como", ["Como 1907"], "#1f4e9c", "#ffffff", "COM", "wave"],
  ["Fiorentina", [], "#5b2b82", "#ffffff", "FIO", "leaf"],
  ["Frosinone", [], "#ffd500", "#004a98", "FRO", "lion"],
  ["Genoa", [], "#0c1c3e", "#c8102e", "GEN", "anchor"],
  ["Lombardia FC", ["Inter Milan", "Inter"], "#0a2d8f", "#ffffff", "LOM", "star"],
  ["Juventus", [], "#111111", "#ffffff", "JUV", "horns"],
  ["Latium", ["Lazio"], "#87d8f7", "#0b2a5b", "LAZ", "eagle"],
  ["Lecce", [], "#ffd200", "#d2001c", "LEC", "sun"],
  ["Milano FC", ["Milan", "AC Milan"], "#d0021b", "#111111", "MIL", "bat"],
  ["Monza", [], "#d50032", "#ffffff", "MON", "crown"],
  ["SSC Napoli", ["Napoli"], "#12a0d7", "#ffffff", "NAP", "mountain"],
  ["Parma", [], "#ffd100", "#1b4094", "PAR", "horns"],
  ["AS Roma", ["Roma"], "#8e1f2f", "#f0bc42", "ROM", "crown"],
  ["Sassuolo", [], "#00a752", "#111111", "SAS", "leaf"],
  ["Torino", ["Torino FC"], "#8a1e32", "#ffffff", "TOR", "horns"],
  ["Udinese", [], "#ffffff", "#111111", "UDI", "tower"],
  ["Venezia", [], "#111111", "#f47b20", "VEN", "ship"],
  // Ligue 1
  ["Angers SCO", [], "#111111", "#ffffff", "ANG"],
  ["AJ Auxerre", [], "#ffffff", "#1a4a9c", "AUX", "cannon"],
  ["Stade Brestois 29", [], "#d8001d", "#ffffff", "BRE", "anchor"],
  ["Havre AC", [], "#79bde8", "#0b2545", "HAC", "ship"],
  ["RC Lens", [], "#e30613", "#ffd100", "RCL", "sun"],
  ["LOSC Lille", [], "#e01e13", "#1d2c5c", "LIL", "lion"],
  ["FC Lorient", [], "#f58113", "#111111", "LOR", "wave"],
  ["OL", ["Olympique Lyonnais"], "#ffffff", "#14387f", "OL", "lion"],
  ["OM", ["Olympique de Marseille"], "#ffffff", "#2faee0", "OM", "wave"],
  ["AS Monaco", [], "#e30613", "#ffffff", "ASM", "crown"],
  ["OGC Nice", [], "#c8102e", "#111111", "NIC", "eagle"],
  ["Paris FC", [], "#10214b", "#7fc4ee", "PFC", "star"],
  ["Paris SG", ["Paris Saint-Germain"], "#004170", "#da291c", "PSG", "tower"],
  ["Stade Rennais FC", ["Stade Rennais"], "#e13327", "#ffffff", "REN"],
  ["RC Strasbourg", ["Strasbourg"], "#009fe3", "#ffffff", "STR", "bird"],
  ["Toulouse FC", [], "#5b2a82", "#ffffff", "TFC"],
  ["ESTAC Troyes", [], "#1d4f9e", "#ffffff", "TRO"],
  ["Le Mans FC", [], "#d2122e", "#f6c500", "LMF"],
  // Bundesliga
  ["FC Bayern München", ["Bayern Munich"], "#dc052d", "#ffffff", "FCB", "star"],
  ["Borussia Dortmund", [], "#fde100", "#111111", "BVB", "bee"],
  ["RB Leipzig", [], "#ffffff", "#dd0741", "RBL", "horns"],
  ["Leverkusen", ["Bayer 04 Leverkusen"], "#111111", "#e32221", "B04", "cannon"],
  ["Frankfurt", ["Eintracht Frankfurt"], "#111111", "#ffffff", "SGE", "eagle"],
  ["SC Freiburg", [], "#e2001a", "#ffffff", "SCF", "tree"],
  ["1. FSV Mainz 05", [], "#c3141e", "#ffffff", "M05"],
  ["TSG Hoffenheim", [], "#1c63b7", "#ffffff", "TSG", "tree"],
  ["VfB Stuttgart", [], "#ffffff", "#e32219", "VfB"],
  ["M'gladbach", [], "#111111", "#00a94f", "BMG", "leaf"],
  ["SV Werder Bremen", [], "#009b5a", "#ffffff", "SVW", "ship"],
  ["FC Augsburg", [], "#ba3733", "#ffffff", "FCA", "tree"],
  ["Union Berlin", ["1. FC Union Berlin"], "#eb1923", "#ffd500", "FCU", "tower"],
  ["1. FC Köln", [], "#ffffff", "#ed1c24", "KÖL", "horns"],
  ["Hamburger SV", [], "#0a3f86", "#ffffff", "HSV", "anchor"],
  ["FC Schalke 04", [], "#004d9d", "#ffffff", "S04"],
  ["SV Elversberg", [], "#111111", "#ffffff", "SVE", "mountain"],
  ["SC Paderborn 07", [], "#005ca9", "#ffffff", "SCP"],
];

function badgeKey(name: string) {
  return name.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/ı/g,"i").replace(/[^a-z0-9]/g,"");
}

const BY_NAME = new Map<string, Emblem>();
for (const [name, aliases, bg, fg, initials, symbol] of ROWS) {
  for (const n of [name, ...aliases]) BY_NAME.set(badgeKey(n), { bg, fg, initials, symbol, mark: name === "Stade Brestois 29" ? "SB29" : initials });
}

/** Icon cards have no club: they share one QUICKBALL shirt and emblem. */
export const ICON_EMBLEM: Emblem = { mark: "ICON", bg: "#17171c", fg: "#d4af37", symbol: "star", initials: "ICON" };

const NOT_A_CLUB: ReadonlySet<string> = new Set(["UNKNOWN", "UNLISTED", "ICON"]);

const COLOURS: [string, string][] = [
  ["#c8102e", "#ffffff"], ["#0b4f9c", "#ffffff"], ["#00753a", "#ffffff"], ["#111111", "#f4d000"],
  ["#ffffff", "#14284b"], ["#f4d000", "#14284b"], ["#5b2a86", "#ffffff"], ["#f47b20", "#111111"],
  ["#6cabdd", "#1c2c5b"], ["#7a1f3d", "#f0d9a0"], ["#14284b", "#6cc5ea"], ["#ffffff", "#c8102e"],
  ["#0f766e", "#ffffff"], ["#111111", "#ffffff"],
];
const KITS: KitPattern[] = ["plain", "stripes", "halves", "hoops", "sash"];

/** Clubs without a hand-picked row: the same name always gets the same colours, symbol and shirt. */
function generated(name: string): Emblem {
  let h = 2166136261;
  for (const ch of name) h = Math.imul(h ^ (ch.codePointAt(0) as number), 16777619) >>> 0;
  const symbols = Object.keys(SYMBOLS) as SymbolName[];
  const [bg, fg] = COLOURS[h % COLOURS.length];
  return {
    bg,
    fg,
    symbol: symbols[(h >>> 8) % symbols.length],
    initials: Array.from(name).slice(0, 3).join("").toLocaleUpperCase("tr"),
    kit: KITS[(h >>> 16) % KITS.length],
  };
}

export function clubEmblem(club: string | null | undefined): Emblem | null {
  const name = club?.trim();
  if (!name || NOT_A_CLUB.has(name.toUpperCase())) return null;
  return BY_NAME.get(badgeKey(name)) ?? generated(name);
}
