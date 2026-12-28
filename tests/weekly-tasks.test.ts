import { test } from "node:test";
import assert from "node:assert/strict";
import { computeWeeklyTasks, turkeyWeekDayKeys, turkeyWeekStart, weeklyWindow } from "../src/server/modules/tasks/weekly-logic.ts";

test("week starts Monday 00:00 Turkey time", () => {
  assert.equal(turkeyWeekStart(new Date("2026-12-27T20:59:00Z")).toISOString(), "2026-12-20T21:00:00.000Z");
  assert.equal(turkeyWeekStart(new Date("2026-12-27T21:00:00Z")).toISOString(), "2026-12-27T21:00:00.000Z");
  assert.deepEqual([turkeyWeekDayKeys(new Date("2026-12-25T10:00:00Z"))[0], turkeyWeekDayKeys(new Date("2026-12-25T10:00:00Z"))[6]], ["2026-12-21", "2026-12-27"]);
});

test("all four targets are needed", () => {
  assert.equal(computeWeeklyTasks({ played: 15, wins: 8, friendMatches: 3, dailyRewards: 5 }).allDone, true);
  assert.equal(computeWeeklyTasks({ played: 40, wins: 8, friendMatches: 2, dailyRewards: 5 }).allDone, false);
});

test("Turkey Monday midnight separates weekly progress across New Year", () => {
  const reset = new Date("2027-01-04T00:00:00+03:00");
  const before = new Date(reset.getTime() - 1);
  const previous = weeklyWindow(before);
  const next = weeklyWindow(reset);
  assert.deepEqual(previous.lt, reset);
  assert.deepEqual(next.gte, reset);
  assert.equal(next.lt.toISOString(), "2027-01-10T21:00:00.000Z");
  assert.equal(turkeyWeekDayKeys(reset).includes("2027-01-03"), false);
  assert.equal(turkeyWeekDayKeys(reset)[0], "2027-01-04");
});
