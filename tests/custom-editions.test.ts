import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { parseCardsCsv, POOL_BY_CATEGORY } from "../src/server/modules/cards/cards-csv.ts";
import { toCardViewData } from "../src/server/modules/cards/card-attributes.ts";
import art from "../src/components/cards/promo-portraits.json" with { type: "json" };

test("Sungur and Sow retain separate identities by edition and share the correct player name", () => {
  const header = "player_name,norm_name,card_category,is_holo,ovr,positions_raw,country,club,league,source,pool,card_key";
  const result = parseCardsCsv(header + "\n" + readFileSync("data/quickball-extra-rows.csv", "utf8"));
  assert.deepEqual(result.report.errors, []);
  for (const [id, original, club, category, ovr, power] of [
    ["gold_cenk_sungur_83_false", "hero_cenk_sungur_87_false", "Fenerbahçe", "GOLD", 83, 445],
    ["hero_kalcha_sow_87_false", "gold_kalcha_sow_78_false", "Beşiktaş", "HERO", 87, 471],
  ] as const) {
    const card = result.cards.find(row => row.id === id);
    const previous = result.cards.find(row => row.id === original);
    assert.ok(card && previous);
    assert.equal(card.normName, previous.normName);
    assert.deepEqual(card.positions, previous.positions);
    assert.equal(card.club, club);
    assert.equal(card.category, category);
    assert.equal(card.ovr, ovr);
    assert.equal(POOL_BY_CATEGORY[card.category], category === "GOLD" ? "STANDARD" : "SPECIAL");
    assert.equal(toCardViewData(card).power, power);
    assert.equal(toCardViewData(card).estimated, false);
    assert.ok(art[id]);
  }
});
