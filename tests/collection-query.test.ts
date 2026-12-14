import { test } from "node:test";
import assert from "node:assert/strict";
import {
  hasActiveFilters,
  normalizeSearch,
  parseCollectionQuery,
  toQueryString,
} from "../src/server/modules/inventory/collection-query.ts";

test("empty query: no filters, page 1", () => {
  const f = parseCollectionQuery({});
  assert.deepEqual(f, { q: "", category: null, position: null, country: null, club: null, ovrMin: null, ovrMax: null, page: 1 });
  assert.equal(hasActiveFilters(f), false);
});

test("search text is lowercased, accent-free and trimmed (matches Card.normName)", () => {
  assert.equal(normalizeSearch("  Kylian   MBAPPÉ "), "kylian mbappe");
  assert.equal(normalizeSearch("İlkay Gündoğan"), "ilkay gundogan");
  assert.equal(normalizeSearch("a".repeat(100)).length, 40);
});

test("category and position: valid values accepted (any case), unknown ignored", () => {
  assert.equal(parseCollectionQuery({ category: "icon" }).category, "ICON");
  assert.equal(parseCollectionQuery({ category: "PLATINUM" }).category, null);
  assert.equal(parseCollectionQuery({ position: "st" }).position, "ST");
  assert.equal(parseCollectionQuery({ position: "XX" }).position, null);
});

test("ovr: valid range, junk ignored, swapped bounds fixed", () => {
  assert.deepEqual(
    [parseCollectionQuery({ ovrMin: "80" }).ovrMin, parseCollectionQuery({ ovrMax: "90" }).ovrMax],
    [80, 90],
  );
  const bad = parseCollectionQuery({ ovrMin: "abc", ovrMax: "100" });
  assert.equal(bad.ovrMin, null);
  assert.equal(bad.ovrMax, null);
  assert.equal(parseCollectionQuery({ ovrMin: "0" }).ovrMin, null);
  const swapped = parseCollectionQuery({ ovrMin: "90", ovrMax: "70" });
  assert.deepEqual([swapped.ovrMin, swapped.ovrMax], [70, 90]);
});

test("page: positive integers only, otherwise 1", () => {
  assert.equal(parseCollectionQuery({ page: "3" }).page, 3);
  assert.equal(parseCollectionQuery({ page: "0" }).page, 1);
  assert.equal(parseCollectionQuery({ page: "-2" }).page, 1);
  assert.equal(parseCollectionQuery({ page: "x" }).page, 1);
  assert.equal(parseCollectionQuery({ page: "99999999" }).page, 1);
});

test("country/club: trimmed text, empty or too long ignored; array params use the first value", () => {
  assert.equal(parseCollectionQuery({ country: "  Brazil " }).country, "Brazil");
  assert.equal(parseCollectionQuery({ country: "" }).country, null);
  assert.equal(parseCollectionQuery({ club: "x".repeat(81) }).club, null);
  assert.equal(parseCollectionQuery({ club: ["Arsenal", "Chelsea"] }).club, "Arsenal");
});

test("toQueryString: keeps active filters, leaves out page 1 and empty filters", () => {
  const f = parseCollectionQuery({ q: "Pelé", category: "ICON", ovrMin: "90", page: "2" });
  assert.equal(toQueryString(f, 1), "?q=pele&category=ICON&ovrMin=90");
  assert.equal(toQueryString(f, 3), "?q=pele&category=ICON&ovrMin=90&page=3");
  assert.equal(toQueryString(parseCollectionQuery({}), 1), "");
  assert.equal(hasActiveFilters(f), true);
});
