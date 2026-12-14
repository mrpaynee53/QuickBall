import { test } from "node:test";
import assert from "node:assert/strict";
import { toCardViewData, safeImageUrl, type CardLike } from "../src/components/cards/card-adapter.ts";

const base: CardLike = {
  id: "std_abc",
  name: "Erling Haaland",
  ovr: 91,
  positions: ["ST", "CF"],
  cardType: "gold",
  isHolo: false,
};

test("maps a record to display data without changing ovr or name", () => {
  const v = toCardViewData(base);
  assert.equal(v.card_key, "std_abc");
  assert.equal(v.player_name, "Erling Haaland");
  assert.equal(v.ovr, 91);
  assert.equal(v.card_category, "GOLD");
  assert.equal(v.positions_raw, "ST CF");
  assert.equal(v.is_holo, false);
});

test("every card type maps to its category", () => {
  const map = { bronze: "BRONZE", silver: "SILVER", gold: "GOLD", icon: "ICON", totw: "TOTW", ucl: "UCL", thunderstruck: "THUNDERSTRUCK" } as const;
  for (const [type, cat] of Object.entries(map)) {
    assert.equal(toCardViewData({ ...base, cardType: type as CardLike["cardType"] }).card_category, cat);
  }
});

test("holo flag is passed through; missing country/club/league/image become null", () => {
  const v = toCardViewData({ ...base, isHolo: true });
  assert.equal(v.is_holo, true);
  assert.equal(v.country, null);
  assert.equal(v.club, null);
  assert.equal(v.league, null);
  assert.equal(v.avatar_url, null);
});

test("custom image: same-site path and https accepted, everything else dropped", () => {
  assert.equal(safeImageUrl("/cards/haaland.png"), "/cards/haaland.png");
  assert.equal(safeImageUrl("https://cdn.example.com/a.png"), "https://cdn.example.com/a.png");
  assert.equal(safeImageUrl("http://insecure.example.com/a.png"), null);
  assert.equal(safeImageUrl("//evil.example/a.png"), null);
  assert.equal(safeImageUrl("javascript:alert(1)"), null);
  assert.equal(safeImageUrl("data:image/png;base64,AAAA"), null);
  assert.equal(safeImageUrl(""), null);
  assert.equal(safeImageUrl(undefined), null);
  assert.equal(toCardViewData({ ...base, avatarUrl: "/cards/x.png" }).avatar_url, "/cards/x.png");
});

test("unknown card type falls back to BRONZE instead of crashing a grid", () => {
  const v = toCardViewData({ ...base, cardType: "weird" as unknown as CardLike["cardType"] });
  assert.equal(v.card_category, "BRONZE");
});
