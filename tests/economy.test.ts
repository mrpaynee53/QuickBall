import { test } from "node:test";
import assert from "node:assert/strict";
import { readRoster } from "../scripts/read-roster.ts";
import { STARTING_BALANCE, cardReferenceValue, cardSellValue } from "../src/server/modules/economy/economy-logic.ts";
import { PACKS, PACK_TYPES, parseIdempotencyKey, parsePackType } from "../src/server/modules/packs/pack-logic.ts";
import { parseCardsCsv } from "../src/server/modules/cards/cards-csv.ts";

// The table exactly as written in GAME_DESIGN.md section 9.
const DESIGN_TABLE: [number, number][] = [
  [64, 1000], [65, 1000], [70, 1000], [71, 1500], [72, 2000], [73, 2500], [74, 3000], [75, 4000],
  [76, 5700], [77, 8200], [78, 11700], [79, 16700], [80, 25000], [81, 32000], [82, 42000],
  [83, 55000], [84, 72000], [85, 100000], [86, 140000], [87, 200000], [88, 290000], [89, 420000],
  [90, 600000], [91, 900000], [92, 1350000], [93, 2000000], [94, 3000000], [95, 4500000], [96, 6000000],
];

test("starting balance is 100,000", () => {
  assert.equal(STARTING_BALANCE, 100_000);
});

test("reference value matches the design table", () => {
  for (const [ovr, value] of DESIGN_TABLE) assert.equal(cardReferenceValue(ovr), value, `OVR ${ovr}`);
});

test("every OVR from 1 to 70 is worth 1,000", () => {
  for (let ovr = 1; ovr <= 70; ovr++) assert.equal(cardReferenceValue(ovr), 1000);
});

test("sell value is 85% of the reference value, rounded down", () => {
  assert.equal(cardSellValue(85), 85_000);
  assert.equal(cardSellValue(60), 850);
  assert.equal(cardSellValue(71), 1275);
  assert.equal(cardSellValue(95), 3_825_000);
  for (const [ovr, value] of DESIGN_TABLE) {
    const sell = cardSellValue(ovr);
    assert.ok(Number.isInteger(sell));
    assert.equal(sell, Math.floor((value * 85) / 100));
  }
});

test("values never go down as OVR goes up", () => {
  for (let ovr = 2; ovr <= 95; ovr++) assert.ok(cardReferenceValue(ovr) >= cardReferenceValue(ovr - 1));
});

test("OVR outside the defined tiers is rejected instead of guessed", () => {
  for (const bad of [0, -1, 97, 100, 70.5, Number.NaN]) assert.throws(() => cardReferenceValue(bad), RangeError);
});

test("pack prices are the approved ones", () => {
  assert.equal(PACKS.GOLD.price, 27_000);
  assert.equal(PACKS.SPECIAL.price, 240_000);
  assert.equal(PACKS.ICONS.price, 550_000);
  assert.deepEqual([...PACK_TYPES], ["GOLD", "SPECIAL", "ICONS"]);
});

test("pack pools: Special has no Icons and no standard cards", () => {
  assert.deepEqual([...PACKS.GOLD.categories], ["GOLD"]);
  assert.deepEqual([...PACKS.ICONS.categories], ["ICON"]);
  assert.deepEqual([...PACKS.SPECIAL.categories].sort(), ["HALL", "HERO", "SCREAM", "THUNDERSTRUCK", "TOTW", "UCL", "UNLEASHED", "WINTER"]);
});

test("parsePackType and parseIdempotencyKey reject bad input", () => {
  assert.equal(parsePackType("GOLD"), "GOLD");
  assert.equal(parsePackType("gold"), null);
  assert.equal(parsePackType("PLATINUM"), null);
  assert.equal(parsePackType(undefined), null);
  assert.equal(parseIdempotencyKey("3f2b8c1e-aaaa-4bbb-8ccc-123456789abc"), "3f2b8c1e-aaaa-4bbb-8ccc-123456789abc");
  assert.equal(parseIdempotencyKey("short"), null);
  assert.equal(parseIdempotencyKey("bad key with spaces!!"), null);
  assert.equal(parseIdempotencyKey(42), null);
});

// Re-checks the "Pack price target" table of GAME_DESIGN.md with the real card file:
// the average loss of every pack must stay close to 20%.
test("real card file: average pack loss is about 20% (GAME_DESIGN.md section 9)", () => {
  const csv = readRoster();
  const { cards } = parseCardsCsv(csv);
  assert.equal(cards.length, 19_815);
  const expected: Record<string, number> = { GOLD: 1975, SPECIAL: 618, ICONS: 222 };
  for (const pack of Object.values(PACKS)) {
    const pool = cards.filter((c) => (pack.categories as readonly string[]).includes(c.category));
    assert.equal(pool.length, expected[pack.id], `${pack.id} pool size`);
    const avgSell = pool.reduce((sum, c) => sum + cardSellValue(c.ovr), 0) / pool.length;
    const loss = 1 - avgSell / pack.price;
    assert.ok(pack.id === "ICONS" ? loss > 0.02 && loss < 0.22 : loss > 0.19 && loss < 0.22, `${pack.id}: average loss ${(loss * 100).toFixed(1)}%`);
  }
});

import { sellValueOrNull } from "../src/server/modules/economy/economy-logic.ts";
test("sellValueOrNull: value in range, null outside", () => {
  assert.equal(sellValueOrNull(85), 85_000);
  assert.equal(sellValueOrNull(97), null);
  assert.equal(sellValueOrNull(0), null);
});
