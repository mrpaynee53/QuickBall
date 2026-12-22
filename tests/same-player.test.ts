import { test } from "node:test";
import assert from "node:assert/strict";
import { emptySquad, isValidSquad, placeCard, playerKey, swapSlots } from "../src/server/modules/squad/squad-logic.ts";

const messi = playerKey("lionel messi", "Argentina");
const gold = { userCardId: "u1", cardId: "gold", playerKey: messi };
const totw = { userCardId: "u2", cardId: "totw", playerKey: messi };
const withGold = () => { const s = emptySquad(); s[0] = gold; return s; };

test("second card of a footballer is refused in starters and bench", () => {
  assert.equal(placeCard(withGold(), 5, totw).ok, false);
  assert.equal(placeCard(withGold(), 12, totw).ok, false);
});
test("his other card may replace him in the same slot", () => {
  assert.equal(placeCard(withGold(), 0, totw).ok, true);
});
test("namesakes from other countries are allowed", () => {
  const other = { userCardId: "u3", cardId: "x", playerKey: playerKey("lionel messi", "Spain") };
  assert.equal(placeCard(withGold(), 3, other).ok, true);
});
test("an old squad with a duplicate can still be edited", () => {
  const s = withGold(); s[1] = totw;
  assert.equal(isValidSquad(s), true);
  assert.equal(swapSlots(s, 0, 1).ok, true);
  assert.equal(placeCard(s, 4, gold).ok, true);
});
