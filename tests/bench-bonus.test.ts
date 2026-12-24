import { test } from "node:test";
import assert from "node:assert/strict";
import { benchBonus } from "../src/lib/bench-bonus.ts";

test("bench bonus: (average - 70) / 5, empty places count as 0, never below 0 or above 5", () => {
  assert.equal(benchBonus([80, 80, 80, 80, 80]), 2);
  assert.equal(benchBonus([90, 90, 90, 90, 90]), 4);
  assert.equal(benchBonus([99, 99, 99, 99, 99]), 5);
  assert.equal(benchBonus([70, 70, 70, 70, 70]), 0);
  assert.equal(benchBonus([90, 90, 90, 90]), 0.4);
  assert.equal(benchBonus([]), 0);
});
