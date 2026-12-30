import test from "node:test";
import assert from "node:assert/strict";
import { visibleMessages } from "../src/components/social/visible-messages.ts";

test("match chat starts at lobby acceptance and leaves social history intact", () => {
  const rows = [1, 2, 3].map(ms => ({ at: new Date(ms).toISOString() }));
  assert.deepEqual(visibleMessages(rows, 2), rows.slice(1));
  assert.deepEqual(visibleMessages(rows, 2, 3), [rows[1]]);
  assert.deepEqual(visibleMessages(rows, 4), []);
  assert.equal(visibleMessages(rows), rows);
  assert.equal(rows.length, 3);
});
