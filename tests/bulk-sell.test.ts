import { test } from "node:test";
import assert from "node:assert/strict";
import { planBulkSell } from "../src/server/modules/inventory/bulk-sell-logic.ts";

const copies = [
  { id: "1", cardId: "a", ovr: 75 },
  { id: "2", cardId: "a", ovr: 75 },
  { id: "3", cardId: "b", ovr: 99 },
  { id: "4", cardId: "c", ovr: 97 },
];

test("duplicates keeps one copy of each card", () => {
  assert.deepEqual(planBulkSell(copies, "duplicates"), { ids: ["2"], payout: 3400 });
});

test("selected sells every copy of the chosen cards, never a card without a value", () => {
  assert.deepEqual(planBulkSell(copies, "selected", ["a", "b", "c"]), { ids: ["1", "2", "3"], payout: 8_506_800 });
});
