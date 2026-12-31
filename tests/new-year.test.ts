import { test } from "node:test";
import assert from "node:assert/strict";
import { giftRows } from "../src/server/modules/packs/new-year.ts";

const midnight = Date.parse("2026-12-31T21:00:00Z");

test("gift lasts only January 1 in Istanbul", () => {
  assert.deepEqual(giftRows("a", midnight - 1), []);
  assert.equal(giftRows("a", midnight).length, 3);
  assert.equal(giftRows("a", midnight + 86_399_999).length, 3);
  assert.deepEqual(giftRows("a", midnight + 86_400_000), []);
});

test("one pack per type, with stable per-account deduplication keys", () => {
  const first = giftRows("a", midnight);
  assert.deepEqual(first.map(row => row.pack), ["GOLD", "SPECIAL", "ICONS"]);
  const keys = new Set<string>();
  for (const id of ["a", "a", "b", "a", "b"]) {
    for (const row of giftRows(id, midnight + keys.size)) {
      assert.equal(row.userId, id);
      keys.add(JSON.stringify([row.userId, row.source]));
    }
  }
  assert.equal(keys.size, 6);
});
