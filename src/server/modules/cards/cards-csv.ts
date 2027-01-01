// Pure parser and validator for the combined card file (quickball_cards_100pct.csv).
// No database, no framework imports: unit-tested with node:test and reused by scripts/import-cards.ts.
//
// Rules from GAME_DESIGN.md: every card version (and every Holo version) is a separate card;
// gold/silver/bronze follow OVR (75+, 65-74, 64 and below); only OVR matters for value and strength.
// The six outfield / goalkeeper attributes are deliberately not read (deferred, v1.4).

import { editionNames } from "./edition-names.ts";
import { GOLD_MIN_OVR, SILVER_MIN_OVR, parseCsv } from "./csv-import.ts";

export const CARD_CATEGORIES = ["BRONZE", "SILVER", "GOLD", "TOTW", "THUNDERSTRUCK", "UCL", "HERO", "ICON", "WINTER", "SCREAM", "HALL", "UNLEASHED"] as const;
export type CardCategoryValue = (typeof CARD_CATEGORIES)[number];
export type CardPool = "STANDARD" | "SPECIAL" | "ICON";

export const POOL_BY_CATEGORY: Record<CardCategoryValue, CardPool> = {
  BRONZE: "STANDARD",
  SILVER: "STANDARD",
  GOLD: "STANDARD",
  TOTW: "SPECIAL",
  THUNDERSTRUCK: "SPECIAL",
  UCL: "SPECIAL",
  HERO: "SPECIAL",
  WINTER: "SPECIAL",
  SCREAM: "SPECIAL",
  HALL: "SPECIAL",
  UNLEASHED: "SPECIAL",
  ICON: "ICON",
};

export const REQUIRED_COLUMNS = [
  "player_name", "norm_name", "card_category", "is_holo", "ovr",
  "positions_raw", "country", "club", "league", "pool", "card_key",
] as const;

export const POSITIONS = new Set([
  "GK", "CB", "LB", "RB", "LWB", "RWB", "CDM", "CM", "CAM", "LM", "RM", "LW", "RW", "CF", "ST",
]);

/** The file has the word "League" in every league cell: a placeholder, not a league. */
const LEAGUE_PLACEHOLDER = "league";

export const HOLO_BONUS = 2;

export type ImportCard = {
  /** card_key from the file. */
  id: string;
  playerName: string;
  normName: string;
  category: CardCategoryValue;
  isHolo: boolean;
  ovr: number;
  /** Primary position first. */
  positions: string[];
  hiddenPositions: number;
  country: string | null;
  club: string | null;
  league: string | null;
};

export type CardsImportReport = {
  dataRows: number;
  keptCards: number;
  errors: { line: number; reason: string; sample: string }[];
  leaguePlaceholdersCleared: number;
  cardsWithHiddenPositions: number;
  countsByCategory: Partial<Record<CardCategoryValue, number>>;
  countsByPool: Record<CardPool, number>;
  /** Card count per OVR inside each pool (input for the pack price check). */
  ovrByPool: Record<CardPool, Record<number, number>>;
};

export type CardsImportResult = { ok: boolean; cards: ImportCard[]; report: CardsImportReport };

function emptyReport(): CardsImportReport {
  return {
    dataRows: 0,
    keptCards: 0,
    errors: [],
    leaguePlaceholdersCleared: 0,
    cardsWithHiddenPositions: 0,
    countsByCategory: {},
    countsByPool: { STANDARD: 0, SPECIAL: 0, ICON: 0 },
    ovrByPool: { STANDARD: {}, SPECIAL: {}, ICON: {} },
  };
}

/**
 * "ST++ LW" or "RW++ RM, CAM, ST, +1" -> positions with the "++" (primary) one first;
 * "+N" counts positions the source hid. Returns null for an unknown position or an empty cell.
 */
export function parsePositionsRaw(raw: string): { positions: string[]; hidden: number } | null {
  const positions: string[] = [];
  let primary: string | null = null;
  let hidden = 0;
  for (const token of raw.split(/[,\s]+/).filter(Boolean)) {
    const extra = /^\+(\d+)$/.exec(token);
    if (extra) {
      hidden += Number(extra[1]);
      continue;
    }
    const pos = token.replace(/\++$/, "");
    if (!POSITIONS.has(pos)) return null;
    if (!positions.includes(pos)) positions.push(pos);
    if (token.endsWith("++") && primary === null) primary = pos;
  }
  if (positions.length === 0) return null;
  if (primary && positions[0] !== primary) {
    positions.splice(positions.indexOf(primary), 1);
    positions.unshift(primary);
  }
  return { positions, hidden };
}

function fallbackNormName(name: string): string {
  return name.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim();
}

export function parseCardsCsv(csvText: string): CardsImportResult {
  const rows = parseCsv(csvText);
  const report = emptyReport();
  const cards: ImportCard[] = [];

  if (rows.length === 0) {
    report.errors.push({ line: 1, reason: "file is empty", sample: "" });
    return { ok: false, cards, report };
  }

  const header = rows[0].map((h) => h.trim());
  const idx = {} as Record<(typeof REQUIRED_COLUMNS)[number], number>;
  let missing = false;
  for (const col of REQUIRED_COLUMNS) {
    const i = header.indexOf(col);
    if (i < 0) {
      report.errors.push({ line: 1, reason: `missing column "${col}"`, sample: header.join(",") });
      missing = true;
    } else {
      idx[col] = i;
    }
  }
  if (missing) return { ok: false, cards, report };

  const dataRows = rows.slice(1);
  report.dataRows = dataRows.length;
  const firstLineOfKey = new Map<string, number>();

  dataRows.forEach((row, i) => {
    const line = i + 2;
    const sample = row.slice(0, 6).join(" | ");
    const fail = (reason: string): void => {
      report.errors.push({ line, reason, sample });
    };
    if (row.length !== header.length) return fail(`expected ${header.length} columns, found ${row.length}`);
    const get = (c: (typeof REQUIRED_COLUMNS)[number]): string => (row[idx[c]] ?? "").trim();

    const id = get("card_key");
    if (!id || /\s/.test(id) || id.length > 200) return fail("card_key is empty, has spaces or is too long");
    const firstLine = firstLineOfKey.get(id);
    if (firstLine !== undefined) return fail(`duplicate card_key "${id}" (first on line ${firstLine})`);
    firstLineOfKey.set(id, line);

    const sourceName = get("player_name");
    if (!sourceName) return fail("empty player_name");
    const alias = /^(totw|thunderstruck|ucl)_/.test(id) ? editionNames.get(sourceName) : undefined;
    const playerName = alias?.[0] ?? sourceName;
    const normName = alias?.[1] ?? (get("norm_name") || fallbackNormName(playerName));

    const category = get("card_category") as CardCategoryValue;
    if (!CARD_CATEGORIES.includes(category)) return fail(`unknown card_category "${get("card_category")}"`);
    const pool = POOL_BY_CATEGORY[category];
    if (get("pool") !== pool) return fail(`pool "${get("pool")}" does not match category ${category} (expected ${pool})`);

    if (!/^\d{1,2}$/.test(get("ovr"))) return fail(`invalid ovr "${get("ovr")}"`);
    const ovr = Number(get("ovr"));
    if (ovr < 1 || ovr > 99) return fail(`ovr ${ovr} out of range`);
    if (category === "GOLD" && ovr < GOLD_MIN_OVR) return fail(`GOLD card with ovr ${ovr} (gold starts at ${GOLD_MIN_OVR})`);
    if (category === "SILVER" && (ovr < SILVER_MIN_OVR || ovr >= GOLD_MIN_OVR)) {
      return fail(`SILVER card with ovr ${ovr} does not match ${SILVER_MIN_OVR}-${GOLD_MIN_OVR - 1}`);
    }
    if (category === "BRONZE" && ovr >= SILVER_MIN_OVR) return fail(`BRONZE card with ovr ${ovr} (bronze is below ${SILVER_MIN_OVR})`);

    const holoRaw = get("is_holo").toLowerCase();
    if (holoRaw !== "true" && holoRaw !== "false") return fail(`invalid is_holo "${get("is_holo")}"`);

    const parsed = parsePositionsRaw(get("positions_raw"));
    if (!parsed) return fail(`invalid positions_raw "${get("positions_raw")}"`);

    const country = get("country") || null;
    const club = get("club") || null;
    let league = get("league") || null;
    if (league !== null && league.toLowerCase() === LEAGUE_PLACEHOLDER) {
      league = null;
      report.leaguePlaceholdersCleared++;
    }

    // Owner decision: a Holo card is rated 2 above the file (and so is worth more). The file itself is not edited.
    const rating = holoRaw === "true" ? Math.min(99, ovr + HOLO_BONUS) : ovr;

    cards.push({
      id,
      playerName,
      normName,
      category,
      isHolo: holoRaw === "true",
      ovr: rating,
      positions: parsed.positions,
      hiddenPositions: parsed.hidden,
      country,
      club,
      league,
    });
    report.countsByCategory[category] = (report.countsByCategory[category] ?? 0) + 1;
    report.countsByPool[pool]++;
    report.ovrByPool[pool][rating] = (report.ovrByPool[pool][rating] ?? 0) + 1;
    if (parsed.hidden > 0) report.cardsWithHiddenPositions++;
  });

  report.keptCards = cards.length;
  return { ok: report.errors.length === 0, cards, report };
}
