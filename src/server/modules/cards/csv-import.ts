// Pure parsing and normalisation of the card CSV files. No database, no framework imports,
// so it can be unit-tested with node:test and reused by the import script.
//
// Card pool rules (GAME_DESIGN.md): only male players, every card version is a separate card.
// Attributes (PAC, SHO, ...) are deliberately NOT read: they are deferred (GAME_DESIGN.md v1.4).

import { createHash } from "node:crypto";

export type CardSource = "standard" | "icons" | "totw" | "ucl" | "thunderstruck";
export type CardType = "bronze" | "silver" | "gold" | "icon" | "totw" | "ucl" | "thunderstruck";

export type ParsedCard = {
  /** Stable id derived from the source data, so re-running the import never duplicates a card. */
  id: string;
  source: CardSource;
  name: string;
  ovr: number;
  /** All known positions, primary position first. */
  positions: string[];
  cardType: CardType;
  isHolo: boolean;
  /** e.g. "RTTK" for UCL cards, otherwise null. */
  version: string | null;
  /** Positions the source hid behind "+N" (the data is incomplete for these cards). */
  hiddenPositions: number;
};

export type ParseReport = {
  source: CardSource;
  rawRows: number;
  keptCards: number;
  skippedRepeatedHeaders: number;
  skippedFakePlayers: number;
  skippedExactDuplicates: number;
  skippedInvalid: { line: number; reason: string; sample: string }[];
  /** Different players that share the same name+age key and got a numbered id. */
  idCollisions: number;
  /** Rows where a stray loan marker "L" was removed from the name. */
  loanMarkersRemoved: number;
};

export type ParseResult = { cards: ParsedCard[]; report: ParseReport };

/** Gold starts at 75 OVR, silver at 65, below that bronze (FC rating bands). */
export const GOLD_MIN_OVR = 75;
export const SILVER_MIN_OVR = 65;

const POSITIONS = new Set([
  "GK", "CB", "LB", "RB", "LWB", "RWB", "CDM", "CM", "CAM", "LM", "RM", "LW", "RW", "CF", "ST",
]);

// ---------- CSV ----------

/** Small RFC 4180 parser: quoted fields, "" escapes, CRLF/LF, optional BOM. */
export function parseCsv(input: string): string[][] {
  const text = input.charCodeAt(0) === 0xfeff ? input.slice(1) : input;
  const rows: string[][] = [];
  let row: string[] = [];
  let field = "";
  let inQuotes = false;

  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (inQuotes) {
      if (c === '"') {
        if (text[i + 1] === '"') {
          field += '"';
          i++;
        } else {
          inQuotes = false;
        }
      } else {
        field += c;
      }
    } else if (c === '"') {
      inQuotes = true;
    } else if (c === ",") {
      row.push(field);
      field = "";
    } else if (c === "\n" || c === "\r") {
      if (c === "\r" && text[i + 1] === "\n") i++;
      row.push(field);
      field = "";
      rows.push(row);
      row = [];
    } else {
      field += c;
    }
  }
  if (field !== "" || row.length > 0) {
    row.push(field);
    rows.push(row);
  }
  return rows.filter((r) => !(r.length === 1 && r[0] === ""));
}

// ---------- helpers ----------

function hashId(prefix: string, key: string): string {
  return `${prefix}_${createHash("sha1").update(key).digest("hex").slice(0, 12)}`;
}

function emptyReport(source: CardSource, rawRows: number): ParseReport {
  return {
    source,
    rawRows,
    keptCards: 0,
    skippedRepeatedHeaders: 0,
    skippedFakePlayers: 0,
    skippedExactDuplicates: 0,
    skippedInvalid: [],
    idCollisions: 0,
    loanMarkersRemoved: 0,
  };
}

function typeFromOvr(ovr: number): CardType {
  if (ovr >= GOLD_MIN_OVR) return "gold";
  if (ovr >= SILVER_MIN_OVR) return "silver";
  return "bronze";
}

/** "74" or, for cards whose rating just changed, "67 +2" (the +2 is the change, 67 is the rating). */
function readOvr(value: string): number | null {
  const m = /^(\d{1,2})(?:\s+[+-]\d+)?$/.exec(value.trim());
  if (!m) return null;
  const n = Number(m[1]);
  return n >= 1 && n <= 99 ? n : null;
}

function isValidOvr(value: string): boolean {
  return readOvr(value) !== null;
}

// ---------- standard cards and icons (header row, "Name POS POS" in one cell) ----------

export function parsePlayerList(csvText: string, source: "standard" | "icons"): ParseResult {
  const rows = parseCsv(csvText);
  const dataRows = rows.slice(1); // first row is the real header
  const report = emptyReport(source, dataRows.length);
  const cards: ParsedCard[] = [];
  const seenRows = new Set<string>();
  const usedKeys = new Map<string, number>();
  const prefix = source === "standard" ? "std" : "ico";

  dataRows.forEach((row, index) => {
    const line = index + 2;
    // The web page marked rating changes with an icon-font word inside the name cell.
    const first = (row[0] ?? "").replace(/\s*arrow_drop_(?:up|down)\s*/g, " ").trim();

    // The scrape repeated the header row inside the data; those are not cards.
    if (first.startsWith("PLAYER")) {
      report.skippedRepeatedHeaders++;
      return;
    }
    if (row.length < 4 || !isValidOvr(row[1] ?? "")) {
      report.skippedInvalid.push({ line, reason: "invalid OVR or too few columns", sample: row.slice(0, 3).join(" | ") });
      return;
    }
    if (first.startsWith("FakePlayer")) {
      report.skippedFakePlayers++;
      return;
    }
    const rowKey = row.join("\u0001");
    if (seenRows.has(rowKey)) {
      report.skippedExactDuplicates++;
      return;
    }
    seenRows.add(rowKey);

    // Positions are the trailing tokens of the first cell.
    const tokens = first.split(/\s+/);
    const positions: string[] = [];
    while (tokens.length > 1 && POSITIONS.has(tokens[tokens.length - 1])) {
      positions.unshift(tokens.pop() as string);
    }
    if (positions.length === 0) {
      report.skippedInvalid.push({ line, reason: "no position found", sample: first });
      return;
    }
    // A lone "L" right before the positions is a loan marker, not part of the name.
    if (tokens.length > 1 && tokens[tokens.length - 1] === "L") {
      tokens.pop();
      report.loanMarkersRemoved++;
    }
    const name = tokens.join(" ");
    if (!name) {
      report.skippedInvalid.push({ line, reason: "empty name", sample: first });
      return;
    }

    const ovr = readOvr(row[1] ?? "") as number;
    // Same name+age but different data = different player: number the id instead of merging.
    const baseKey = `${first}|${(row[3] ?? "").trim()}`;
    const seen = usedKeys.get(baseKey) ?? 0;
    usedKeys.set(baseKey, seen + 1);
    if (seen > 0) report.idCollisions++;
    const key = seen === 0 ? baseKey : `${baseKey}#${seen + 1}`;

    cards.push({
      id: hashId(prefix, key),
      source,
      name,
      ovr,
      positions,
      cardType: source === "icons" ? "icon" : typeFromOvr(ovr),
      isHolo: false,
      version: null,
      hiddenPositions: 0,
    });
  });

  report.keptCards = cards.length;
  return { cards, report };
}

// ---------- special cards (no header, "92 Name [Holo] TYPE" in the first cell) ----------

const SPECIAL_NAME_RE = /^(\d{1,2})\s+(.+?)(\s+Holo)?\s+(TOTW|Thunderstruck|UCL\s+\S+)$/;

export function parseSpecialList(csvText: string, source: "totw" | "ucl" | "thunderstruck"): ParseResult {
  const rows = parseCsv(csvText);
  const report = emptyReport(source, rows.length);
  const cards: ParsedCard[] = [];
  const seen = new Set<string>();

  rows.forEach((row, index) => {
    const line = index + 1;
    const raw = (row[0] ?? "").trim();
    const m = SPECIAL_NAME_RE.exec(raw);
    if (!m || row.length < 4 || !isValidOvr(row[1] ?? "")) {
      report.skippedInvalid.push({ line, reason: "unrecognised row format", sample: raw });
      return;
    }
    const ovr = readOvr(row[1] ?? "") as number;
    if (Number(m[1]) !== ovr) {
      report.skippedInvalid.push({ line, reason: "rating in name differs from OVR column", sample: raw });
      return;
    }
    const typeLabel = m[4];
    const expected = source === "ucl" ? "UCL" : source === "totw" ? "TOTW" : "Thunderstruck";
    if (!typeLabel.startsWith(expected)) {
      report.skippedInvalid.push({ line, reason: `card type "${typeLabel}" does not belong in the ${source} file`, sample: raw });
      return;
    }
    if (seen.has(raw)) {
      report.skippedExactDuplicates++;
      return;
    }
    seen.add(raw);

    // Position cell looks like "ST++ LW" or "RW++ RM, CAM, ST, +1" ("+1" = one position hidden).
    const positions: string[] = [];
    let primary: string | null = null;
    let hidden = 0;
    for (const token of (row[3] ?? "").split(/[,\s]+/).filter(Boolean)) {
      const extra = /^\+(\d+)$/.exec(token);
      if (extra) {
        hidden += Number(extra[1]);
        continue;
      }
      const pos = token.replace(/\++$/, "");
      if (!POSITIONS.has(pos)) continue;
      if (!positions.includes(pos)) positions.push(pos);
      if (token.endsWith("++") && primary === null) primary = pos;
    }
    if (positions.length === 0) {
      report.skippedInvalid.push({ line, reason: "no position found", sample: raw });
      return;
    }
    if (primary && positions[0] !== primary) {
      positions.splice(positions.indexOf(primary), 1);
      positions.unshift(primary);
    }

    cards.push({
      id: hashId(source, raw),
      source,
      name: m[2].trim(),
      ovr,
      positions,
      cardType: source,
      isHolo: Boolean(m[3]),
      version: typeLabel.startsWith("UCL") ? typeLabel.replace(/^UCL\s+/, "") : null,
      hiddenPositions: hidden,
    });
  });

  report.keptCards = cards.length;
  return { cards, report };
}
