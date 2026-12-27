import assert from "node:assert/strict";
import { test } from "node:test";
import { DRAFT_COINS, DRAFT_COOLDOWN_MS, DRAFT_ENTRY, cooldownLeft, sample, shootout, draftFits, draftPositions, arrangeBench, benchPosition, DRAFT_SQUAD_SIZE } from "../src/server/modules/draft/draft-logic.ts";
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

test("best non-starters go to the bench, the rest are reserves, captain follows", () => {
  const starters = Array.from({ length: 11 }, (_, i) => `s${i}`);
  const others = [80, 90, 81, 89, 82, 88, 83, 87, 84, 86].map((n) => `o${n}`);
  const ovr = (id: string) => Number(id.slice(1));
  const r = arrangeBench([...starters, ...others], 11, ovr);
  assert.equal(r.picks.length, DRAFT_SQUAD_SIZE);
  assert.deepEqual(r.picks.slice(0, 11), starters);
  assert.deepEqual(r.picks.slice(11, 16), ["o90", "o89", "o88", "o87", "o86"]);
  assert.deepEqual(r.picks.slice(16), ["o84", "o83", "o82", "o81", "o80"]);
  assert.equal(r.picks[r.captainSlot!], "o80");
  assert.equal(arrangeBench([...starters, ...others], 3, ovr).captainSlot, 3);
});

test("reserves repeat the bench positions", () => {
  assert.deepEqual([11, 15, 16, 20].map(benchPosition), ["GK", "LW", "GK", "LW"]);
});
