import test from "node:test";
import assert from "node:assert/strict";
import { readRoster } from "../scripts/read-roster.ts";
import { parseCardsCsv } from "../src/server/modules/cards/cards-csv.ts";
import { cardPower } from "../src/server/modules/cards/card-attributes.ts";

const roster = parseCardsCsv(readRoster());
assert.ok(roster.ok);
const cards = new Map(roster.cards.map(c => [c.id, c]));

test("only keepers use keeper fields and their six stats determine power", () => {
  for (const card of cards.values()) {
    const result = cardPower(card);
    assert.equal(result.attributes.startsWith("K"), card.positions[0] === "GK", card.id);
    if (card.positions[0] !== "GK") continue;
    assert.match(result.attributes, /^K\d{12}$/);
    assert.equal(result.power, result.values.reduce((sum, n) => sum + n, 0));
    assert.ok(result.values.every(n => n > 0 && n <= 99));
  }
});

test("preserve native data and upgrade inferred stats from the original rating", () => {
  const winter = cardPower(cards.get("winter_121605")!);
  assert.equal(winter.attributes, "K919085996190");
  assert.equal(winter.estimated, false);
  for (const id of ["icon_rustu_recber_87_false", "gold_david_raya_88_false", "icon_fernando_muslera_89_false"]) {
    const card = cards.get(id)!;
    const base = cardPower(card);
    assert.equal(base.estimated, true);
    assert.ok(base.power > 400);
    const up = cardPower({ ...card, baseOvr: card.ovr, ovr: card.ovr + 3 });
    assert.equal(up.power, base.power + Math.round(base.power * 0.036));
  }
});

test("base, special and holo editions share display and search names without changing IDs", () => {
  for (const [base, special] of [
    ["gold_lamine_yamal_90_false", "totw_lamine_yamal_nasraoui_ebana_91"],
    ["gold_david_raya_88_false", "totw_david_raya_martin_89"],
  ]) {
    const original = cards.get(base)!;
    assert.ok(original, base);
    for (const suffix of ["_true", "_false"]) {
      const edition = cards.get(special + suffix)!;
      assert.equal(edition.playerName, original.playerName);
      assert.equal(edition.normName, original.normName);
    }
  }
  assert.equal(cards.get("icon_ronaldo_94_false")!.playerName, "Ronaldo");
});
