import { test } from "node:test";
import assert from "node:assert/strict";
import { POSITION_TRAINING_PRICE, isPosition, learnablePositions, withLearnedPositions } from "../src/server/modules/positions/position-logic.ts";

test("price is 10,000 coins (owner decision)", () => {
  assert.equal(POSITION_TRAINING_PRICE, 10_000);
});

test("learnable positions come from the close-position table", () => {
  assert.deepEqual(learnablePositions(["LW"], []), ["LM", "CF"]);
  assert.deepEqual(learnablePositions(["ST"], []), ["CF"]);
  assert.deepEqual(learnablePositions(["CM"], []), ["CDM", "CAM", "LM", "RM"]);
});

test("positions the card already has or has learned are not offered again", () => {
  assert.deepEqual(learnablePositions(["ST", "CF"], []), ["CF"]);
  assert.deepEqual(learnablePositions(["LW"], ["LM"]), ["CF"]);
});

test("learned positions are not a new starting point (no drifting away)", () => {
  // LW learned LM: LM's neighbours (CAM, CM, RM, LWB) must NOT become learnable
  const out = learnablePositions(["LW"], ["LM"]);
  for (const p of ["CAM", "CM", "RM", "LWB"]) assert.ok(!out.includes(p as never));
});

test("goalkeepers and unknown positions learn nothing", () => {
  assert.deepEqual(learnablePositions(["GK"], []), []);
  assert.deepEqual(learnablePositions(["XX"], []), []);
  assert.equal(isPosition("GK"), true);
  assert.equal(isPosition("XX"), false);
  assert.equal(isPosition(5), false);
});

test("withLearnedPositions adds them after the card's own positions", () => {
  const card = { id: "c1", positions: ["LW", "ST"] };
  const learned = new Map([["c1", ["LM"]]]);
  assert.deepEqual(withLearnedPositions(card, learned).positions, ["LW", "ST", "LM"]);
  assert.equal(withLearnedPositions(card, new Map()), card);
  assert.equal(withLearnedPositions({ id: "c2", positions: ["CB"] }, learned).positions.length, 1);
});

test("side positions on the card are bought too; only main-position neighbours are added", () => {
  assert.deepEqual(learnablePositions(["ST", "CDM"], []), ["CDM", "CF"]); // not CB, although CB is next to CDM
  assert.deepEqual(learnablePositions(["ST", "CDM"], ["CDM"]), ["CF"]);
});
