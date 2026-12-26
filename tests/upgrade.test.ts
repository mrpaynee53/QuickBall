import { test } from "node:test";
import assert from "node:assert/strict";
import { upgradePrice } from "../src/server/modules/upgrades/upgrade-logic.ts";
import { cardReferenceValue, cardSellValue } from "../src/server/modules/economy/economy-logic.ts";

test("90 to 93 costs 110% of a 93 in total, and steps add up to the same", () => {
  assert.equal(upgradePrice(90, 0, 3), 1_600_000);
  assert.equal(upgradePrice(90, 0, 1)! + upgradePrice(90, 1, 2)!, 1_600_000);
});
test("upgrading then selling never makes a profit", () => {
  for (let base = 1; base <= 94; base++)
    for (let n = 1; n <= Math.min(3, 95 - base); n++) {
      const price = upgradePrice(base, 0, n)!;
      assert.ok(price > 0);
      assert.ok(cardSellValue(base + n) - cardSellValue(base) < price);
      assert.ok(cardReferenceValue(base) + price > cardReferenceValue(base + n));
    }
});
test("at most +3 and never above 95", () => {
  assert.equal(upgradePrice(80, 0, 4), null);
  assert.equal(upgradePrice(80, 2, 2), null);
  assert.equal(upgradePrice(94, 0, 2), null);
  assert.equal(upgradePrice(99, 0, 1), null);
});
