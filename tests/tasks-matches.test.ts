import { test } from "node:test";
import assert from "node:assert/strict";
import { computeDailyTasks } from "../src/server/modules/tasks/tasks-logic.ts";

const base = { bulkClaims: 0, hourlyClaims: 0, cardSales: 0 };

test("with matches active, playing and winning complete their tasks", () => {
  const t = computeDailyTasks({ ...base, matchesPlayed: 1, matchWins: 0 }, true);
  assert.equal(t.tasks.find((x) => x.id === "play_match")?.done, true);
  assert.equal(t.tasks.find((x) => x.id === "win_match")?.done, false);
  const w = computeDailyTasks({ ...base, matchesPlayed: 2, matchWins: 1 }, true);
  assert.equal(w.tasks.find((x) => x.id === "win_match")?.done, true);
  assert.equal(w.tasks.find((x) => x.id === "win_match")?.progress, 1);
});

test("a loss or a draw plays a match but does not win one", () => {
  const t = computeDailyTasks({ ...base, matchesPlayed: 3, matchWins: 0 }, true);
  assert.equal(t.tasks.find((x) => x.id === "play_match")?.done, true);
  assert.equal(t.tasks.find((x) => x.id === "win_match")?.done, false);
});

test("without the match system the match tasks stay inactive (old behaviour) and all five can finish when active", () => {
  const off = computeDailyTasks({ ...base, matchesPlayed: 5, matchWins: 5 });
  assert.equal(off.tasks.filter((x) => !x.active).length, 2);
  assert.equal(off.rewardUnlocked, false);
  const all = computeDailyTasks({ bulkClaims: 1, hourlyClaims: 3, cardSales: 1, matchesPlayed: 1, matchWins: 1 }, true);
  assert.equal(all.allDone, true);
  assert.equal(all.rewardUnlocked, true);
});
