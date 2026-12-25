import { test } from "node:test";
import assert from "node:assert/strict";
import { DEFAULT_AWAY_KIT, DEFAULT_HOME_KIT, matchKits, parseKit } from "../src/lib/kit.ts";

test("only #rrggbb is a kit colour", () => {
  assert.equal(parseKit("#AABBCC"), "#aabbcc");
  for (const bad of ["red", "#fff", "#12345g", null, 5]) assert.equal(parseKit(bad), null);
});

test("defaults and clashing kits", () => {
  assert.deepEqual(matchKits(null, null), { home: DEFAULT_HOME_KIT, away: DEFAULT_AWAY_KIT });
  assert.deepEqual(matchKits("#ff0000", "#f00505"), { home: "#ff0000", away: "#ffffff" });
  assert.deepEqual(matchKits("#ffffff", "#fafafa"), { home: "#ffffff", away: "#111111" });
});
