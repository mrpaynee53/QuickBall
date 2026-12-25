import { test } from "node:test";
import assert from "node:assert/strict";
import { shirtNumbers } from "../src/lib/shirt-numbers.ts";
import { parseTeamAction } from "../src/server/modules/squad/squad-logic.ts";

test("chosen numbers are kept, the rest get free numbers by position", () => {
  const n = shirtNumbers([
    { id: "gk", position: "GK" },
    { id: "a", position: "CB" },
    { id: "b", position: "CB" },
    { id: "c", position: "ST", number: 4 },
  ]);
  assert.deepEqual([...n.entries()].sort(), [["a", 5], ["b", 15], ["c", 4], ["gk", 1]]);
});

test("number action accepts 1-99 or null only", () => {
  assert.deepEqual(parseTeamAction({ action: "number", slotIndex: 0, number: 99 }), { action: "number", slotIndex: 0, number: 99 });
  assert.ok(parseTeamAction({ action: "number", slotIndex: 0, number: null }));
  for (const number of [0, 100, 1.5, "7"]) assert.equal(parseTeamAction({ action: "number", slotIndex: 0, number }), null);
});
