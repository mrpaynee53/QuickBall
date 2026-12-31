import { test } from "node:test";
import assert from "node:assert/strict";
import { readRoster } from "../scripts/read-roster.ts";
import { parseCardsCsv } from "../src/server/modules/cards/cards-csv.ts";
import { toCardViewData } from "../src/components/cards/card-adapter.ts";
import { linkValue } from "../src/lib/chemistry.ts";
import { isIconCard } from "../src/lib/icon-card.ts";

const roster = parseCardsCsv(readRoster());
const cards = new Map(roster.cards.map(c => [c.id, toCardViewData(c)] as const));

test("all Heroes and non-Icon seasonal cards show a club and league", () => {
  assert.ok(roster.ok);
  for (const card of cards.values()) {
    if (!["HERO", "WINTER", "SCREAM", "HALL", "UNLEASHED"].includes(card.card_category)) continue;
    if (isIconCard(card)) continue;
    assert.ok(card.club && card.league, card.card_key);
  }
});

test("Hero league links work in both directions while nationality alone stays yellow", () => {
  const ginola = cards.get("scream_120559")!;
  assert.equal(ginola.club, "Paris SG");
  assert.equal(ginola.league, "Ligue 1");
  const partner = { ...ginola, card_key: "test", club: "OL", country: "Brazil" };
  assert.equal(linkValue(ginola, partner), 2);
  assert.equal(linkValue(partner, ginola), 2);
  assert.equal(linkValue(ginola, { ...partner, league: "Serie A", country: "France" }), 1);
  assert.equal(linkValue(ginola, { ...partner, league: "Serie A" }), 0);
  assert.equal(linkValue(ginola, cards.get("winter_121590")!), 1);
  assert.equal(linkValue(cards.get("winter_121467")!, partner), 2);
  assert.equal(linkValue(cards.get("icon_sergen_yalcin_86_false")!, cards.get("hall_119986")!), 2);
});

test("Hall and Unleashed share clubs and retain ordinary league links", () => {
  for (const card of cards.values()) {
    if (card.card_category !== "HALL") continue;
    const other = [...cards.values()].find(c => c.card_category === "UNLEASHED" && c.player_name === card.player_name);
    assert.equal(card.club, other?.club);
    assert.equal(card.league, other?.league);
  }
  assert.equal(linkValue(cards.get("hall_119978")!, cards.get("unleashed_120792")!), 1);
});
