import { test } from "node:test";
import assert from "node:assert/strict";
import { revealFor } from "../src/components/packs/pack-reveal-logic.ts";

test("walkout thresholds: Gold 85, Special 89, Icons 90", () => {
  for (const [category, limit] of [["GOLD", 85], ["TOTW", 89], ["UCL", 89], ["HERO", 89], ["WINTER", 89], ["SCREAM", 89], ["HALL", 89], ["UNLEASHED", 89],  ["THUNDERSTRUCK", 89], ["ICON", 90]] as const) {
    assert.equal(revealFor(category, limit - 1).big, false, category);
    assert.equal(revealFor(category, limit).big, true, category);
  }
});
