import { test } from "node:test";
import assert from "node:assert/strict";
import { MARKET_FEE_PERCENT, marketPrice, parseBuyInput } from "../src/server/modules/market/market-logic.ts";
import { cardReferenceValue, cardSellValue } from "../src/server/modules/economy/economy-logic.ts";

test("market price is the reference value (same as the pack value table)", () => {
  assert.equal(marketPrice(85), 100_000);
  assert.equal(marketPrice(60), 1_000);
  assert.equal(marketPrice(95), 4_500_000);
  assert.equal(marketPrice(99), 10_000_000);
  for (let ovr = 1; ovr <= 96; ovr++) assert.equal(marketPrice(ovr), cardReferenceValue(ovr));
});

test("no price (not for sale) outside the value table", () => {
  for (const bad of [0, -1, 97, 98, 100, 70.5, Number.NaN]) assert.equal(marketPrice(bad), null);
});

test("no commission, and buying then selling back always loses exactly the 15% sell difference", () => {
  assert.equal(MARKET_FEE_PERCENT, 0);
  for (const ovr of [60, 71, 85, 90, 95, 96, 99]) {
    const price = marketPrice(ovr) as number;
    assert.equal(price - cardSellValue(ovr), price - Math.floor((price * 85) / 100));
    assert.ok(cardSellValue(ovr) < price);
  }
});

test("parseBuyInput accepts only a short non-empty string card id", () => {
  assert.equal(parseBuyInput({ cardId: "gold_erling_haaland_91_false" }), "gold_erling_haaland_91_false");
  for (const bad of [null, {}, { cardId: "" }, { cardId: 5 }, { cardId: "x".repeat(201) }]) assert.equal(parseBuyInput(bad), null);
});

import { ovrsInPriceRange } from "../src/server/modules/market/market-logic.ts";
import { hasActiveMarketFilters, marketQueryString, parseMarketQuery } from "../src/server/modules/market/market-query.ts";

test("price range turns into the OVRs that fit it", () => {
  assert.deepEqual(ovrsInPriceRange(100_000, 100_000), [85]);
  assert.deepEqual(ovrsInPriceRange(3_000_000, null), [94, 95, 96, 99]);
  assert.equal(ovrsInPriceRange(null, null).length, 97);
  assert.deepEqual(ovrsInPriceRange(50_000_000, null), []);
  assert.equal(ovrsInPriceRange(null, 1_000).length, 70);
});

test("market query: country and price are read, junk ignored, swapped price bounds fixed", () => {
  const f = parseMarketQuery({ country: " Turkey ", priceMin: "100.000", priceMax: "5000" });
  assert.equal(f.country, "Turkey");
  assert.deepEqual([f.priceMin, f.priceMax], [5000, 100000]);
  const bad = parseMarketQuery({ priceMin: "abc", priceMax: "-5" });
  assert.deepEqual([bad.priceMin, bad.priceMax], [null, null]);
  assert.equal(hasActiveMarketFilters(parseMarketQuery({})), false);
  assert.equal(hasActiveMarketFilters(parseMarketQuery({ priceMax: "1000" })), true);
});

test("market query string keeps country and price, leaves page 1 out", () => {
  const f = parseMarketQuery({ country: "Brazil", priceMin: "1000", page: "2" });
  assert.equal(marketQueryString(f, 1), "?country=Brazil&priceMin=1000");
  assert.equal(marketQueryString(f, 3), "?country=Brazil&page=3&priceMin=1000");
  assert.equal(marketQueryString(parseMarketQuery({}), 1), "");
});
