import assert from "node:assert/strict";
import { test } from "node:test";
import { DRAFT_COINS, DRAFT_COOLDOWN_MS, DRAFT_ENTRY, cooldownLeft, sample, shootout, draftFits, draftPositions } from "../src/server/modules/draft/draft-logic.ts";
import { createRng } from "../src/engine/match/rng.ts";

test("two wins give the entry back, three give 20k profit", () => {
  assert.equal(DRAFT_COINS[0], 0);
  assert.equal(DRAFT_COINS[2], DRAFT_ENTRY);
  assert.equal(DRAFT_COINS[3], DRAFT_ENTRY + 20_000);
  assert.equal(DRAFT_COINS[4], 120_000);
});

test("cooldown lasts one hour after the run ends", () => {
  const end = new Date("2026-12-26T12:00:00Z");
  assert.equal(cooldownLeft(null, end), 0);
  assert.equal(cooldownLeft(end, end), DRAFT_COOLDOWN_MS);
  assert.equal(cooldownLeft(end, new Date(end.getTime() + DRAFT_COOLDOWN_MS)), 0);
});

test("offers have no repeats and a shootout always has a fair winner", () => {
  const rng = createRng("draft");
  assert.equal(new Set(sample([1, 2, 3, 4, 5, 6], 5, (n) => rng.int(n))).size, 5);
  let home = 0;
  for (let i = 0; i < 4000; i++) {
    const s = shootout((n) => rng.int(n));
    assert.notEqual(s.home, s.away);
    if (s.home > s.away) home++;
  }
  assert.ok(home > 1850 && home < 2150, `home won ${home}`);
});

test("LB and LM cards stand in for LWB; printed positions count in full", () => {
  assert.equal(draftFits(["LB"], "LWB"), true);
  assert.equal(draftFits(["ST"], "LWB"), false);
  assert.deepEqual(draftPositions(["LM", "LW"], "LWB"), ["LM", "LW", "LWB"]);
  assert.deepEqual(draftPositions(["ST"], "CB"), ["ST"]);
});
