import { test } from "node:test";
import assert from "node:assert/strict";
import { MARKET_FEE_PERCENT, marketPrice, parseBuyInput } from "../src/server/modules/market/market-logic.ts";
import { cardReferenceValue, cardSellValue } from "../src/server/modules/economy/economy-logic.ts";

test("market price is the reference value (same as the pack value table)", () => {
  assert.equal(marketPrice(85), 100_000);
  assert.equal(marketPrice(60), 1_000);
  assert.equal(marketPrice(95), 4_500_000);
  assert.equal(marketPrice(99), 10_000_000);
  for (let ovr = 1; ovr <= 95; ovr++) assert.equal(marketPrice(ovr), cardReferenceValue(ovr));
});

test("no price (not for sale) outside the value table", () => {
  for (const bad of [0, -1, 96, 98, 100, 70.5, Number.NaN]) assert.equal(marketPrice(bad), null);
});

test("no commission, and buying then selling back always loses exactly the 15% sell difference", () => {
  assert.equal(MARKET_FEE_PERCENT, 0);
  for (const ovr of [60, 71, 85, 90, 95, 99]) {
    const price = marketPrice(ovr) as number;
    assert.equal(price - cardSellValue(ovr), price - Math.floor((price * 85) / 100));
    assert.ok(cardSellValue(ovr) < price);
  }
});

test("parseBuyInput accepts only a short non-empty string card id", () => {
  assert.equal(parseBuyInput({ cardId: "gold_erling_haaland_91_false" }), "gold_erling_haaland_91_false");
  for (const bad of [null, {}, { cardId: "" }, { cardId: 5 }, { cardId: "x".repeat(201) }]) assert.equal(parseBuyInput(bad), null);
});
