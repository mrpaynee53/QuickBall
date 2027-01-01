import { test } from "node:test";
import assert from "node:assert/strict";
import { powerText, type QuickballCardData } from "../src/components/cards/card-types.ts";

test("keeper displays omit estimate labels without changing outfield estimates", () => {
  const card: QuickballCardData = {
    card_key: "sample", player_name: "Sample", card_category: "GOLD", is_holo: false,
    positions_raw: "GK", ovr: 80, power: 450, estimated: true,
  };
  assert.equal(powerText(card), "450");
  assert.equal(powerText({ ...card, positions_raw: "CM", attributes: "K808080806070" }), "450");
  assert.equal(powerText({ ...card, positions_raw: "CM" }), "450 (tahmini)");
  assert.equal(powerText({ ...card, positions_raw: "CM", estimated: false }), "450");
});
