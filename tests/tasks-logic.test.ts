import { test } from "node:test";
import assert from "node:assert/strict";
import { computeDailyTasks, nextTurkeyReset, turkeyDayStart } from "../src/server/modules/tasks/tasks-logic.ts";

test("Turkey day starts at 00:00 Turkey time (21:00 UTC the day before)", () => {
  assert.equal(turkeyDayStart(new Date("2026-12-17T10:00:00Z")).toISOString(), "2026-12-16T21:00:00.000Z");
  assert.equal(turkeyDayStart(new Date("2026-12-17T20:59:59Z")).toISOString(), "2026-12-16T21:00:00.000Z");
  assert.equal(turkeyDayStart(new Date("2026-12-17T21:00:00Z")).toISOString(), "2026-12-17T21:00:00.000Z");
});
test("exactly at Turkey midnight belongs to the new day; next reset is 24h later", () => {
  const midnight = new Date("2026-12-16T21:00:00Z"); // 00:00 on 17 Dec in Turkey
  assert.equal(turkeyDayStart(midnight).getTime(), midnight.getTime());
  assert.equal(nextTurkeyReset(midnight).toISOString(), "2026-12-17T21:00:00.000Z");
});
test("same rule in summer (Turkey is fixed UTC+3)", () => {
  assert.equal(turkeyDayStart(new Date("2026-07-01T12:00:00Z")).toISOString(), "2026-06-30T21:00:00.000Z");
});
test("progress: bulk 1, hourly 3, sale 1 complete the three active tasks", () => {
  const r = computeDailyTasks({ bulkClaims: 1, hourlyClaims: 3, cardSales: 1 });
  assert.deepEqual(r.tasks.map((t) => t.done), [true, true, false, true, false]);
  assert.equal(r.completedActive, 3);
});
test("progress is capped at the target", () => {
  const r = computeDailyTasks({ bulkClaims: 2, hourlyClaims: 24, cardSales: 9 });
  assert.deepEqual(r.tasks.filter((t) => t.active).map((t) => t.progress), [1, 3, 1]);
});
test("2 hourly claims is not done", () => {
  const r = computeDailyTasks({ bulkClaims: 0, hourlyClaims: 2, cardSales: 0 });
  assert.equal(r.tasks[1].done, false);
  assert.equal(r.tasks[1].progress, 2);
});
test("match tasks are inactive, never done, and the reward stays locked", () => {
  const r = computeDailyTasks({ bulkClaims: 1, hourlyClaims: 3, cardSales: 1 });
  for (const id of ["win_match", "play_match"]) {
    const t = r.tasks.find((x) => x.id === id)!;
    assert.equal(t.active, false);
    assert.equal(t.done, false);
  }
  assert.equal(r.rewardUnlocked, false);
  assert.equal(r.allDone, false);
});
test("when matches exist all five tasks are active and the reward can unlock", () => {
  const r = computeDailyTasks({ bulkClaims: 0, hourlyClaims: 0, cardSales: 0 }, true);
  assert.equal(r.rewardUnlocked, true);
  assert.equal(r.tasks.every((t) => t.active), true);
});
