import { test } from "node:test";
import assert from "node:assert/strict";
import { parseCardsCsv, parsePositionsRaw } from "../src/server/modules/cards/cards-csv.ts";

const HEADER = "player_name,norm_name,card_category,is_holo,ovr,positions_raw,country,club,league,source_file,pool,card_key";
const ERLING = "Erling Haaland,erling haaland,GOLD,False,91,ST,Norway,Manchester City,League,fc27_all.csv,STANDARD,gold_erling_haaland_91_false";
const PELE = "Pelé,pele,ICON,False,95,CAM ST,Brazil,ICON,ICON,fc27_icons.csv,ICON,icon_pele_95_false";
const TOTW_H = "Kylian Mbappé,kylian mbappe,TOTW,True,92,ST++ LW,France,Real Madrid,League,futbin_special.csv,SPECIAL,totw_kylian_mbappe_92_true";
const TOTW = "Kylian Mbappé,kylian mbappe,TOTW,False,92,ST++ LW,France,Real Madrid,League,futbin_special.csv,SPECIAL,totw_kylian_mbappe_92_false";
const UCL = 'Ousmane Dembélé,ousmane dembele,UCL,False,91,"ST++ RM, CAM, RW",France,Paris SG,League,futbin_special.csv,SPECIAL,ucl_ousmane_dembele_91_false';
const TS = 'Lamine Yamal Nasraoui Ebana,lamine yamal nasraoui ebana,THUNDERSTRUCK,True,93,"RW++ RM, CAM, ST, +1",Spain,FC Barcelona,League,futbin_special.csv,SPECIAL,thunderstruck_lamine_yamal_nasraoui_ebana_93_true';
const csv = (...rows: string[]) => [HEADER, ...rows].join("\n");
const std = (category: string, ovr: number, key: string) =>
  `Test Player,test player,${category},False,${ovr},CM,Spain,Club,League,fc27_all.csv,STANDARD,${key}`;

test("real sample rows of every source parse into cards", () => {
  const r = parseCardsCsv(csv(ERLING, PELE, TOTW_H, TOTW, UCL, TS));
  assert.equal(r.ok, true);
  assert.equal(r.cards.length, 6);
  const by = (id: string) => r.cards.find((c) => c.id === id)!;
  const e = by("gold_erling_haaland_91_false");
  assert.equal(e.playerName, "Erling Haaland");
  assert.equal(e.category, "GOLD");
  assert.equal(e.ovr, 91);
  assert.equal(e.country, "Norway");
  assert.equal(e.club, "Manchester City");
  assert.deepEqual(e.positions, ["ST"]);
  assert.equal(by("icon_pele_95_false").category, "ICON");
  assert.equal(by("icon_pele_95_false").normName, "pele");
});

test("Holo and normal version of the same player are two separate cards", () => {
  const r = parseCardsCsv(csv(TOTW_H, TOTW));
  assert.equal(r.cards.length, 2);
  assert.equal(r.cards.find((c) => c.isHolo)!.id, "totw_kylian_mbappe_92_true");
  assert.equal(r.cards.find((c) => !c.isHolo)!.id, "totw_kylian_mbappe_92_false");
});

test("positions: '++' primary first, '+1' counted as hidden, plain lists kept in order", () => {
  const r = parseCardsCsv(csv(PELE, UCL, TS));
  const by = (id: string) => r.cards.find((c) => c.id === id)!;
  assert.deepEqual(by("icon_pele_95_false").positions, ["CAM", "ST"]);
  assert.deepEqual(by("ucl_ousmane_dembele_91_false").positions, ["ST", "RM", "CAM", "RW"]);
  const ts = by("thunderstruck_lamine_yamal_nasraoui_ebana_93_true");
  assert.deepEqual(ts.positions, ["RW", "RM", "CAM", "ST"]);
  assert.equal(ts.hiddenPositions, 1);
  assert.equal(r.report.cardsWithHiddenPositions, 1);
});

test("parsePositionsRaw: primary moved to front, bad or empty input rejected", () => {
  assert.deepEqual(parsePositionsRaw("LW RW++"), { positions: ["RW", "LW"], hidden: 0 });
  assert.equal(parsePositionsRaw("XX"), null);
  assert.equal(parsePositionsRaw(""), null);
  assert.equal(parsePositionsRaw("+2"), null);
});

test("the word 'League' is a placeholder and becomes null; real values (incl. ICON) stay", () => {
  const r = parseCardsCsv(csv(ERLING, PELE, TOTW_H, TOTW, UCL, TS));
  assert.equal(r.report.leaguePlaceholdersCleared, 5);
  assert.equal(r.cards.find((c) => c.id === "gold_erling_haaland_91_false")!.league, null);
  const pele = r.cards.find((c) => c.id === "icon_pele_95_false")!;
  assert.equal(pele.club, "ICON");
  assert.equal(pele.league, "ICON");
});

test("report counts per category, pool and OVR (input for the pack price check)", () => {
  const r = parseCardsCsv(csv(ERLING, PELE, TOTW_H, TOTW, UCL, TS)).report;
  assert.deepEqual(r.countsByPool, { STANDARD: 1, SPECIAL: 4, ICON: 1 });
  assert.equal(r.countsByCategory.TOTW, 2);
  assert.equal(r.ovrByPool.SPECIAL[92], 1);
  assert.equal(r.ovrByPool.SPECIAL[91], 1);
  assert.equal(r.ovrByPool.SPECIAL[95], 1);
  assert.equal(r.ovrByPool.SPECIAL[94], 1); // Holo: file 92 + 2
});

test("duplicate card_key is an error, never silently merged", () => {
  const r = parseCardsCsv(csv(ERLING, ERLING));
  assert.equal(r.ok, false);
  assert.match(r.report.errors[0].reason, /duplicate card_key/);
  assert.match(r.report.errors[0].reason, /line 2/);
});

test("OVR bands: gold 75+, silver 65-74, bronze 64 and below", () => {
  assert.equal(parseCardsCsv(csv(std("GOLD", 75, "a"), std("SILVER", 74, "b"), std("SILVER", 65, "c"), std("BRONZE", 64, "d"))).ok, true);
  assert.equal(parseCardsCsv(csv(std("GOLD", 74, "a"))).ok, false);
  assert.equal(parseCardsCsv(csv(std("SILVER", 75, "a"))).ok, false);
  assert.equal(parseCardsCsv(csv(std("SILVER", 64, "a"))).ok, false);
  assert.equal(parseCardsCsv(csv(std("BRONZE", 65, "a"))).ok, false);
});

test("pool must match the category", () => {
  const r = parseCardsCsv(csv(ERLING.replace("STANDARD", "SPECIAL")));
  assert.equal(r.ok, false);
  assert.match(r.report.errors[0].reason, /does not match category/);
});

test("bad values are reported with their line: category, holo, ovr, position, column count", () => {
  const cases: [string, RegExp][] = [
    [ERLING.replace("GOLD", "PLATINUM"), /unknown card_category/],
    [ERLING.replace("False", "Maybe"), /invalid is_holo/],
    [ERLING.replace(",91,", ",9x,"), /invalid ovr/],
    [ERLING.replace(",ST,", ",XX,"), /invalid positions_raw/],
    [ERLING + ",extra", /columns/],
  ];
  for (const [row, re] of cases) {
    const r = parseCardsCsv(csv(row));
    assert.equal(r.ok, false, row);
    assert.match(r.report.errors[0].reason, re);
    assert.equal(r.report.errors[0].line, 2);
  }
});

test("a missing required column stops the import", () => {
  const r = parseCardsCsv(csv(ERLING).replace("club,", "klub,"));
  assert.equal(r.ok, false);
  assert.match(r.report.errors[0].reason, /missing column "club"/);
  assert.equal(r.cards.length, 0);
});

test("BOM and CRLF line endings are handled", () => {
  const r = parseCardsCsv("\ufeff" + csv(ERLING, UCL).replace(/\n/g, "\r\n") + "\r\n");
  assert.equal(r.ok, true);
  assert.equal(r.cards.length, 2);
});

test("an empty file is an error", () => {
  assert.equal(parseCardsCsv("").ok, false);
});

test("Hero is its own category in the Special pool", () => {
  const row = "Test Hero,test hero,HERO,False,88,CM,Spain,Club,League,quickball,SPECIAL,hero_test_88_false";
  const result = parseCardsCsv(csv(row));
  assert.equal(result.ok, true);
  assert.equal(result.cards[0].category, "HERO");
  assert.equal(result.report.countsByPool.SPECIAL, 1);
  assert.equal(result.report.countsByPool.ICON, 0);
});
