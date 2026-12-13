import { test } from "node:test";
import assert from "node:assert/strict";
import { parseCsv, parsePlayerList, parseSpecialList } from "../src/server/modules/cards/csv-import.ts";

const HEADER = '"PLAYER push_pin","OVR arrow_downward","POT unfold_more","AGE unfold_more","PAC","SHO","PAS","DRI","DEF","PHY","VAL","WAG"';
const row = (name: string, ovr: number, age: number) =>
  `"${name}","${ovr}","90","${age}","80","80","80","80","80","80","$1M","$1K"`;

test("parseCsv: BOM, quoted commas, escaped quotes, CRLF", () => {
  const rows = parseCsv('\ufeffa,"b,c","d ""q"" e"\r\nx,y,z\r\n');
  assert.deepEqual(rows, [
    ["a", "b,c", 'd "q" e'],
    ["x", "y", "z"],
  ]);
});

test("parseCsv: height field with inch mark stays one field", () => {
  const rows = parseCsv(`1,"182cm | 6'0"" Explosive"\n`);
  assert.deepEqual(rows, [["1", `182cm | 6'0" Explosive`]]);
});

test("standard: splits name and positions, assigns gold/silver/bronze by OVR", () => {
  const csv = [
    HEADER,
    row("Erling Haaland ST", 91, 25),
    row("Kylian Mbappé ST LW", 75, 27),
    row("Some Silver CM", 74, 24),
    row("Some Silver Low CM", 65, 24),
    row("Some Bronze CB", 64, 30),
  ].join("\n");
  const { cards } = parsePlayerList(csv, "standard");
  assert.equal(cards.length, 5);
  assert.deepEqual(cards[1].positions, ["ST", "LW"]);
  assert.equal(cards[1].name, "Kylian Mbappé");
  assert.deepEqual(cards.map((c) => c.cardType), ["gold", "gold", "silver", "silver", "bronze"]);
});

test("standard: repeated header rows are skipped, not turned into cards", () => {
  const csv = [HEADER, row("A B ST", 80, 20), HEADER, row("C D GK", 70, 22), HEADER].join("\n");
  const { cards, report } = parsePlayerList(csv, "standard");
  assert.equal(cards.length, 2);
  assert.equal(report.skippedRepeatedHeaders, 2);
  assert.equal(report.skippedInvalid.length, 0);
});

test("standard: exact duplicate rows are merged, different players with the same name are kept", () => {
  const csv = [
    HEADER,
    row("Ben Davies CB", 74, 33),
    row("Ben Davies CB", 74, 33), // identical -> duplicate
    row("Ben Davies CB", 68, 30), // other player, same name
  ].join("\n");
  const { cards, report } = parsePlayerList(csv, "standard");
  assert.equal(cards.length, 2);
  assert.equal(report.skippedExactDuplicates, 1);
  assert.notEqual(cards[0].id, cards[1].id);
});

test("standard: same name and age but different data gets a numbered id", () => {
  const csv = [HEADER, row("Twin Name CM", 70, 25), row("Twin Name CM", 71, 25)].join("\n");
  const { cards, report } = parsePlayerList(csv, "standard");
  assert.equal(cards.length, 2);
  assert.equal(report.idCollisions, 1);
  assert.notEqual(cards[0].id, cards[1].id);
});

test("standard: loan marker L is removed from the name", () => {
  const { cards, report } = parsePlayerList([HEADER, row("Moise Kean L ST", 80, 25)].join("\n"), "standard");
  assert.equal(cards[0].name, "Moise Kean");
  assert.deepEqual(cards[0].positions, ["ST"]);
  assert.equal(report.loanMarkersRemoved, 1);
});

test("icons: FakePlayer placeholders are skipped, real icons get type icon", () => {
  const csv = [HEADER, row("Pelé CAM ST", 95, 85), row("FakePlayer GK", 70, 50), row("FakePlayer CB", 70, 50)].join("\n");
  const { cards, report } = parsePlayerList(csv, "icons");
  assert.equal(cards.length, 1);
  assert.equal(cards[0].cardType, "icon");
  assert.equal(report.skippedFakePlayers, 2);
});

test("ids are stable across runs and do not collide between sources", () => {
  const a = parsePlayerList([HEADER, row("Same Name ST", 90, 20)].join("\n"), "standard").cards[0];
  const b = parsePlayerList([HEADER, row("Same Name ST", 90, 20)].join("\n"), "standard").cards[0];
  const c = parsePlayerList([HEADER, row("Same Name ST", 90, 20)].join("\n"), "icons").cards[0];
  assert.equal(a.id, b.id);
  assert.notEqual(a.id, c.id);
});

const TOTW =
  '92 Kylian Mbappé TOTW,92,25K,ST++ LW,3.79M 3.9%,3.95M 6.51%,97.0 ST - AF,5,4,97,92,81,93,31,78,152,2255,"182cm | 6\'0"" Explosive"\n' +
  '92 Kylian Mbappé Holo TOTW,92,37.5K,ST++ LW,4.5M 23.4%,6.89M 1.59%,97.0 ST - AF,5,4,97,92,81,93,31,78,30,2255,"182cm | 6\'0"" Explosive"\n';

test("totw: Holo is a separate card, name and rating are cleaned", () => {
  const { cards } = parseSpecialList(TOTW, "totw");
  assert.equal(cards.length, 2);
  assert.equal(cards[0].name, "Kylian Mbappé");
  assert.equal(cards[1].name, "Kylian Mbappé");
  assert.equal(cards[0].isHolo, false);
  assert.equal(cards[1].isHolo, true);
  assert.equal(cards[0].cardType, "totw");
  assert.notEqual(cards[0].id, cards[1].id);
  assert.deepEqual(cards[0].positions, ["ST", "LW"]);
});

test("thunderstruck: hidden positions (+1) are counted, primary position first", () => {
  const csv =
    '93 Lamine Yamal Nasraoui Ebana Holo Thunderstruck,93,56.25K,"RW++ RM, CAM, ST, +1",4.9M,4.65M 6.08%,97.0 RM - W,5,4,91,88,91,96,44,73,339,2291.0,"181cm | 5\'11"" Avg & Lean Explosive"\n';
  const { cards } = parseSpecialList(csv, "thunderstruck");
  assert.equal(cards.length, 1);
  assert.equal(cards[0].name, "Lamine Yamal Nasraoui Ebana");
  assert.equal(cards[0].isHolo, true);
  assert.deepEqual(cards[0].positions, ["RW", "RM", "CAM", "ST"]);
  assert.equal(cards[0].hiddenPositions, 1);
  assert.equal(cards[0].cardType, "thunderstruck");
});

test("ucl: version label RTTK is stored, holo detected", () => {
  const csv =
    '"91 Ousmane Dembélé Holo UCL RTTK","91","35.62K","ST++ RM, CAM, RW","3.62M","4.3M","96.4 ST - AF","5","5","91","90","85","94","56","71","31","2333","178cm | 5\'10"" Explosive"\n';
  const { cards } = parseSpecialList(csv, "ucl");
  assert.equal(cards[0].cardType, "ucl");
  assert.equal(cards[0].version, "RTTK");
  assert.equal(cards[0].isHolo, true);
  assert.equal(cards[0].name, "Ousmane Dembélé");
});

test("special: a card of the wrong type in a file is rejected, not silently accepted", () => {
  const { cards, report } = parseSpecialList(TOTW, "ucl");
  assert.equal(cards.length, 0);
  assert.equal(report.skippedInvalid.length, 2);
});

test("special: rating in the name must match the OVR column", () => {
  const csv = "92 Test Player TOTW,91,25K,ST++,1,1,1,5,4,1,1,1,1,1,1,1,1,x\n";
  const { cards, report } = parseSpecialList(csv, "totw");
  assert.equal(cards.length, 0);
  assert.equal(report.skippedInvalid[0].reason, "rating in name differs from OVR column");
});

test("standard: rating-change marker is stripped from the name and OVR '67 +2' reads as 67", () => {
  const csv = [HEADER, '"Tony Strata arrow_drop_up RB LB RM LM","67 +2","76 +2","21","80","80","80","80","80","80","$1M","$1K"'].join("\n");
  const { cards, report } = parsePlayerList(csv, "standard");
  assert.equal(cards.length, 1);
  assert.equal(cards[0].name, "Tony Strata");
  assert.equal(cards[0].ovr, 67);
  assert.equal(cards[0].cardType, "silver");
  assert.deepEqual(cards[0].positions, ["RB", "LB", "RM", "LM"]);
  assert.equal(report.skippedInvalid.length, 0);
});

test("icons: a FakePlayer with a rating-change marker is still skipped as fake", () => {
  const csv = [HEADER, '"FakePlayer arrow_drop_up ST","68 +2","72 +1","50","80","80","80","80","80","80","$1M","$1K"'].join("\n");
  const { cards, report } = parsePlayerList(csv, "icons");
  assert.equal(cards.length, 0);
  assert.equal(report.skippedFakePlayers, 1);
});

test("names that merely contain the letters 'arrow' are untouched", () => {
  const { cards } = parsePlayerList([HEADER, row("Musa Barrow LW LM ST CAM", 78, 27)].join("\n"), "standard");
  assert.equal(cards[0].name, "Musa Barrow");
});
