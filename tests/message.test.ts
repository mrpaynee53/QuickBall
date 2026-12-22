import { test } from "node:test";
import assert from "node:assert/strict";
import { parseMessage } from "../src/server/modules/social/message-logic.ts";

test("message: trimmed, 1-300 characters, text only", () => {
  assert.equal(parseMessage("  selam "), "selam");
  for (const bad of ["", "   ", "a".repeat(301), 5, undefined]) assert.equal(parseMessage(bad), null);
});
