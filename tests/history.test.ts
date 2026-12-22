import { test } from "node:test";
import assert from "node:assert/strict";
import { tally } from "../src/server/modules/matches/history-logic.ts";

test("tally counts wins, draws and losses", () => {
  assert.deepEqual(tally([]), { played: 0, win: 0, draw: 0, loss: 0 });
  assert.deepEqual(tally([{ result: "win" }, { result: "win" }, { result: "draw" }, { result: "loss" }]), { played: 4, win: 2, draw: 1, loss: 1 });
});
