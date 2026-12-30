import { test } from "node:test";
import assert from "node:assert/strict";
import portraits from "../src/components/cards/portraits86.json" with { type: "json" };
import { existsSync } from "node:fs";
import { toCardViewData } from "../src/components/cards/card-adapter.ts";
import { clubEmblem } from "../src/components/cards/club-emblems.ts";
import { flagUrl } from "../src/components/cards/country-flags.ts";

const base = { id: "x", playerName: "X", category: "GOLD" as const, isHolo: false, ovr: 80, positions: ["ST"] };

test("unknown and unlisted values are hidden", () => {
  const c = toCardViewData({ ...base, country: "Unknown", club: "Unlisted", league: "Unlisted" });
  assert.deepEqual([c.country, c.club, c.league], [null, null, null]);
});

test("flags exist on disk and club spellings share an emblem", () => {
  for (const n of ["England", "Türkiye", "Turkey", "France"]) assert.ok(existsSync(`public${flagUrl(n)}`), n);
  assert.deepEqual(clubEmblem("Ipswich"), clubEmblem("Ipswich Town"));
  assert.equal(clubEmblem("Beşiktaş")?.symbol, "eagle");
  assert.equal(clubEmblem("Unlisted"), null);
});

test("Icon kits have their own assets, separate from regular and special cards", () => {
  const entries = Object.entries(portraits);
  const otherKits = new Set(entries.filter(([id]) => !id.startsWith("icon_")).map(([, path]) => path));
  for (const [id, path] of entries) {
    if (!id.startsWith("icon_")) continue;
    assert.ok(!otherKits.has(path), id);
    assert.ok(existsSync("public" + path), id);
  }
});
