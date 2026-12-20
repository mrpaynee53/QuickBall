import { test } from "node:test";
import assert from "node:assert/strict";
import { nextTurkeyReset, turkeyDayKey, turkeyDayStart } from "../src/server/modules/tasks/tasks-logic.ts";

test("the day key is the Turkey calendar day, not the UTC day", () => {
  // 21:30 UTC on 19 Dec is already 00:30 on 20 Dec in Turkey (UTC+3)
  assert.equal(turkeyDayKey(new Date("2026-12-19T21:30:00Z")), "2026-12-20");
  assert.equal(turkeyDayKey(new Date("2026-12-19T20:59:59Z")), "2026-12-19");
  assert.equal(turkeyDayKey(new Date("2026-12-20T12:00:00Z")), "2026-12-20");
});

test("the key changes exactly when the Turkey day resets", () => {
  const now = new Date("2026-12-20T10:00:00Z");
  const reset = nextTurkeyReset(now);
  assert.notEqual(turkeyDayKey(new Date(reset.getTime() - 1)), turkeyDayKey(reset));
  assert.equal(turkeyDayKey(turkeyDayStart(now)), turkeyDayKey(now));
});
