import { test } from "node:test";
import assert from "node:assert/strict";
import { linkValue, teamChemistry, type ChemSlot } from "../src/lib/chemistry.ts";
import type { QuickballCardData } from "../src/components/cards/card-types.ts";

const card = (extra: Partial<QuickballCardData> = {}): QuickballCardData => ({ card_key: "k", player_name: "P", card_category: "GOLD", is_holo: false, ovr: 80, positions_raw: "ST", ...extra });

test("links: colors, including the icon rule", () => {
  assert.equal(linkValue(card(), card()), 0);
  assert.equal(linkValue(card({ league: "L" }), card({ league: "L" })), 1);
  assert.equal(linkValue(card({ club: "C" }), card({ club: "C" })), 2);
  assert.equal(linkValue(card({ card_category: "ICON" }), card()), 1);
  assert.equal(linkValue(card({ card_category: "ICON", country: "TR" }), card({ country: "TR" })), 2);
});

test("team chemistry is capped at 100", () => {
  const slots: ChemSlot[] = Array.from({ length: 11 }, (_, i) => ({ index: i, x: i * 9, y: 50, entry: { card: card({ club: "C" }), fit: "exact" } }));
  assert.equal(teamChemistry(slots).total, 100);
});

test("yellow is a little behind green", () => {
  const team = (extra: Partial<QuickballCardData>): ChemSlot[] => Array.from({ length: 11 }, (_, i) => ({ index: i, x: i * 9, y: 50, entry: { card: card(extra), fit: "exact" } }));
  assert.equal(teamChemistry(team({ league: "L" })).total, 95);
  assert.equal(teamChemistry(team({ club: "C" })).total, 100);
});

test("Winter Icons link as Icons without changing the Winter category", () => {
  const pele = card({ card_category: "WINTER", card_key: "winter_121590", country: "Brazil" });
  const maradona = card({ card_category: "WINTER", card_key: "winter_121498", country: "Argentina" });
  assert.equal(linkValue(pele, maradona), 2);
  assert.equal(linkValue(card({ card_category: "ICON" }), pele), 2);
  assert.equal(linkValue(pele, card({ country: "Brazil" })), 2);
  assert.equal(linkValue(card({ country: "France" }), pele), 1);
  assert.equal(pele.card_category, "WINTER");
  for (const key of ["winter_121467", "winter_121477", "winter_121497"]) {
    assert.equal(linkValue(card({ card_category: "WINTER", card_key: key }), card()), 0);
  }
  assert.equal(linkValue({ ...pele, card_category: "GOLD" }, card()), 0);
});
