import { test } from "node:test";
import assert from "node:assert/strict";
import { revealFor } from "../src/components/packs/pack-reveal-logic.ts";

test("walkout thresholds: Gold 85, Special 89, Icons 90", () => {
  for (const [category, limit] of [["GOLD", 85], ["TOTW", 89], ["UCL", 89], ["HERO", 89], ["WINTER", 89], ["SCREAM", 89], ["HALL", 89], ["UNLEASHED", 89],  ["THUNDERSTRUCK", 89], ["ICON", 90]] as const) {
    assert.equal(revealFor(category, limit - 1).big, false, category);
    assert.equal(revealFor(category, limit).big, true, category);
  }
});

import { readRoster } from "../scripts/read-roster.ts";
import { parseCardsCsv, POOL_BY_CATEGORY } from "../src/server/modules/cards/cards-csv.ts";
import { toCardViewData } from "../src/server/modules/cards/card-attributes.ts";

test("every pack edition has a full six-stat view and matching power", () => {
  const { cards, ok } = parseCardsCsv(readRoster());
  assert.ok(ok);
  const pools = new Set<string>();
  for (const card of cards) {
    const pool = POOL_BY_CATEGORY[card.category];
    if (pool === "STANDARD" && card.category !== "GOLD") continue;
    pools.add(pool);
    const view = toCardViewData(card);
    assert.match(view.attributes, /^K?\d{12}$/, card.id);
    const sum = view.attributes.match(/\d\d/g)!.reduce((n, v) => n + Number(v), 0);
    assert.equal(view.power, sum, card.id);
  }
  assert.deepEqual([...pools].sort(), ["ICON", "SPECIAL", "STANDARD"]);
});
