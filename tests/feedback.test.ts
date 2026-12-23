import { test } from "node:test";
import assert from "node:assert/strict";
import { FEEDBACK_MAX, parseFeedback } from "../src/lib/feedback.ts";

test("feedback is trimmed, keeps new lines and has a length limit", () => {
  assert.equal(parseFeedback("  Güzel fikir\r\nikinci satır  "), "Güzel fikir\nikinci satır");
  for (const bad of ["", "    ", "abc", "a".repeat(FEEDBACK_MAX + 1), 5, undefined]) assert.equal(parseFeedback(bad), null);
  assert.equal(parseFeedback("a".repeat(FEEDBACK_MAX))?.length, FEEDBACK_MAX);
});
