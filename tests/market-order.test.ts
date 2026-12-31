import { test } from "node:test";
import assert from "node:assert/strict";
import { ratingWindow, rankedIds } from "../src/server/modules/market/market-order.ts";

test("market ranks whole OVR groups by six stats before pagination", () => {
  const groups = [90,88,87].map(ovr => ({ ovr, _count: { _all: ovr === 88 ? 4 : 1 } }));
  const cards = [
    { id: "icon_alex_de_souza_88_false", ovr: 88 },
    { id: "icon_edinson_cavani_88_false", ovr: 88 },
    { id: "icon_adriano_88_false", ovr: 88 },
    { id: "icon_juninho_pernambucano_88_false", ovr: 88 },
    { id: "icon_mesut_ozil_90_false", ovr: 90 },
    { id: "icon_ricardo_quaresma_87_false", ovr: 87 },
  ];
  const pages = [1,2,3].flatMap(page => {
    const w = ratingWindow(groups, page, 2);
    return rankedIds(cards.filter(c => w.ratings.includes(c.ovr)), w.localStart, 2);
  });
  assert.deepEqual(pages, [4,2,1,0,3,5].map(i => cards[i].id));
  assert.equal(ratingWindow(groups, 999, 2).page, 3);
  assert.deepEqual(ratingWindow([], 1, 2).ratings, []);
});

test("market handles newer editions already stored in the database", () => {
  const cards = [
    { id: "icon_robert_lewandowski_92_false", ovr: 92 },
    { id: "icon_cristiano_ronaldo_99_false", ovr: 99 },
    { id: "icon_lionel_messi_99_false", ovr: 99 },
  ];
  assert.deepEqual(rankedIds(cards, 0, 3), [cards[1].id, cards[2].id, cards[0].id]);
});
