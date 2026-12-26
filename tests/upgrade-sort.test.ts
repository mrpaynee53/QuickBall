import assert from "node:assert/strict";
import { test } from "node:test";
import { sortByUpgradedOvr } from "../src/server/modules/upgrades/upgrade-logic.ts";

const card = (id: string, ovr: number, ...upgrades: number[]) => ({ id, ovr, playerName: id, owners: upgrades.map((upgrade) => ({ upgrade })) });

test("an upgraded card is ordered by its new rating, using the best copy", () => {
  const sorted = sortByUpgradedOvr([card("a", 90, 0), card("b", 88, 0, 3), card("c", 92, 0), card("d", 91, 0)]);
  assert.deepEqual(sorted.map((c) => c.id), ["c", "b", "d", "a"]);
});
