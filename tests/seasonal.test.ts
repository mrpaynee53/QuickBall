import { test } from "node:test";
import assert from "node:assert/strict";
import { readRoster } from "../scripts/read-roster.ts";
import { parseCardsCsv } from "../src/server/modules/cards/cards-csv.ts";
import { toCardViewData } from "../src/server/modules/cards/card-attributes.ts";
import { marketPrice } from "../src/server/modules/market/market-logic.ts";
import { PACKS } from "../src/server/modules/packs/pack-logic.ts";
import { pickClaimCardIds } from "../src/server/modules/claims/claim-rules.ts";
import portraits from "../src/components/cards/promo-portraits.json" with { type: "json" };
import stats from "../src/server/modules/cards/promo-attributes.json" with { type: "json" };

test("seasonal editions have art, exact attributes, market prices and Special eligibility", () => {
  const { cards, ok } = parseCardsCsv(readRoster());
  assert.ok(ok);
  const ids = cards.map(c => c.id);
  const promo = cards.filter(c => Object.hasOwn(stats, c.id));
  assert.equal(promo.length, 142);
  assert.equal(promo.filter(c => c.ovr >= 90).length, 27);
  assert.deepEqual(Object.keys(stats).sort(), Object.keys(portraits).sort());
  assert.deepEqual(promo.filter(c => c.ovr === 96).map(c => c.normName).sort(), ["diego armando maradona","pele"]);
  for (const card of promo) {
    const view = toCardViewData(card);
    assert.equal(view.card_category, card.category);
    assert.match(view.attributes, card.positions[0] === "GK" ? /^K\d{12}$/ : /^\d{12}$/);
    assert.equal(view.estimated, false);
    assert.ok(marketPrice(card.ovr));
    assert.deepEqual(Object.values(PACKS).filter(p => p.categories.includes(card.category)).map(p => p.id), ["SPECIAL"]);
    assert.equal(pickClaimCardIds(ids, 1, () => ids.indexOf(card.id))[0], card.id);
  }
});
