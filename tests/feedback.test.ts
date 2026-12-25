import { test } from "node:test";
import assert from "node:assert/strict";
import { parseFeedback } from "../src/lib/feedback.ts";

test("feedback is trimmed, keeps new lines and has no upper length limit", () => {
  assert.equal(parseFeedback("  Güzel fikir\r\nikinci satır  "), "Güzel fikir\nikinci satır");
  for (const bad of ["", "    ", "abc", 5, undefined]) assert.equal(parseFeedback(bad), null);
  assert.equal(parseFeedback("a".repeat(20_000))?.length, 20_000);
});
