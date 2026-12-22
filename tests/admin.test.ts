import { test } from "node:test";
import assert from "node:assert/strict";
import { isAdmin, parseGrantAmount } from "../src/server/modules/admin/admin-logic.ts";

test("only listed usernames are admin; unset means nobody", () => {
  assert.equal(isAdmin("enes", undefined), false);
  assert.equal(isAdmin("enes", ""), false);
  assert.equal(isAdmin("enes", "Ali, Enes"), true);
  assert.equal(isAdmin("enesx", "enes"), false);
});

test("grant amount: whole, positive, at most 10 million", () => {
  assert.equal(parseGrantAmount(100_000), 100_000);
  for (const bad of [0, -5, 1.5, 10_000_001, "100", NaN, undefined]) assert.equal(parseGrantAmount(bad), null);
});
