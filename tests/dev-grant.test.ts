import { test } from "node:test";
import assert from "node:assert/strict";
import { GRANT_POOLS, isDevGrantUser, parseGrantInput, pickWithReplacement } from "../src/server/modules/inventory/dev-grant-logic.ts";

test("parseGrantInput: valid pools and counts 1-24", () => {
  assert.deepEqual(parseGrantInput("claim", "12"), { pool: "claim", count: 12 });
  assert.deepEqual(parseGrantInput("icon", "1"), { pool: "icon", count: 1 });
  assert.deepEqual(parseGrantInput("special", " 24 "), { pool: "special", count: 24 });
});

test("parseGrantInput: rejects unknown pool, bad or out-of-range count, non-strings", () => {
  assert.equal(parseGrantInput("platinum", "5"), null);
  assert.equal(parseGrantInput("toString", "5"), null);
  assert.equal(parseGrantInput("gold", "0"), null);
  assert.equal(parseGrantInput("gold", "25"), null);
  assert.equal(parseGrantInput("gold", "-3"), null);
  assert.equal(parseGrantInput("gold", "1e2"), null);
  assert.equal(parseGrantInput("gold", ""), null);
  assert.equal(parseGrantInput(undefined, "5"), null);
  assert.equal(parseGrantInput("gold", null), null);
});

test("pools follow GAME_DESIGN v1.7: claim has every category, Special has no Icons", () => {
  assert.deepEqual([...GRANT_POOLS.claim].sort(), ["BRONZE", "GOLD", "HALL", "HERO", "ICON", "SCREAM", "SILVER", "THUNDERSTRUCK", "TOTW", "UCL", "UNLEASHED", "WINTER"]);
  assert.ok(!GRANT_POOLS.special.includes("ICON" as never));
  assert.deepEqual([...GRANT_POOLS.icon], ["ICON"]);
});

test("isDevGrantUser: unset or empty variable allows nobody; comma list, case-insensitive", () => {
  assert.equal(isDevGrantUser("ahmet", undefined), false);
  assert.equal(isDevGrantUser("ahmet", ""), false);
  assert.equal(isDevGrantUser("ahmet", "  ,  "), false);
  assert.equal(isDevGrantUser("ahmet", "Ahmet"), true);
  assert.equal(isDevGrantUser("ahmet", "ali, ahmet ,veli"), true);
  assert.equal(isDevGrantUser("ahmetx", "ahmet"), false);
});

test("pickWithReplacement: right count, only pool items, duplicates possible", () => {
  const out = pickWithReplacement(["a", "b", "c"], 10, () => 1);
  assert.equal(out.length, 10);
  assert.ok(out.every((x) => x === "b"));
  assert.deepEqual(pickWithReplacement([], 5, () => 0), []);
  let i = 0;
  assert.deepEqual(pickWithReplacement(["a", "b"], 4, () => i++ % 2), ["a", "b", "a", "b"]);
});
