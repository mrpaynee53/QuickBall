import { test } from "node:test";
import assert from "node:assert/strict";
import { toCardViewData, safeImageUrl, type CardLike } from "../src/components/cards/card-adapter.ts";
import { leagueForClub } from "../src/components/cards/club-leagues.ts";
import { linkValue } from "../src/lib/chemistry.ts";

const base: CardLike = {
  id: "gold_erling_haaland_91_false",
  playerName: "Erling Haaland",
  category: "GOLD",
  isHolo: false,
  ovr: 91,
  positions: ["ST", "CF"],
  country: "Norway",
  club: "Manchester City",
  league: null,
};

test("maps a Card row to display data without changing ovr or name", () => {
  const v = toCardViewData(base);
  assert.equal(v.card_key, "gold_erling_haaland_91_false");
  assert.equal(v.player_name, "Erling Haaland");
  assert.equal(v.ovr, 91);
  assert.equal(v.card_category, "GOLD");
  assert.equal(v.positions_raw, "ST CF");
  assert.equal(v.is_holo, false);
  assert.equal(v.country, "Norway");
  assert.equal(v.club, "Manchester City");
  assert.equal(v.league, "Premier League"); // empty in the data, filled from the club
});

test("a league that is in the data wins over the club's league", () => {
  assert.equal(toCardViewData({ ...base, league: "Some Other League" }).league, "Some Other League");
});

test("unknown club: league stays empty", () => {
  assert.equal(toCardViewData({ ...base, club: "Nowhere FC" }).league, null);
  assert.equal(toCardViewData({ ...base, club: null }).league, null);
});

test("leagueForClub: spellings, accents and case", () => {
  assert.equal(leagueForClub("Man Utd"), "Premier League");
  assert.equal(leagueForClub("West Ham"), "Premier League");
  assert.equal(leagueForClub("Spurs"), "Premier League");
  assert.equal(leagueForClub("besiktas"), "Süper Lig");
  assert.equal(leagueForClub("  FC BARCELONA "), "LaLiga");
  assert.equal(leagueForClub("ICON"), null);
  assert.equal(leagueForClub(""), null);
});

test("same league now gives a yellow link: Robertson (Scotland, Spurs) and a West Ham player from another country", () => {
  const rob = toCardViewData({ ...base, country: "Scotland", club: "Spurs" });
  const other = toCardViewData({ ...base, country: "Ghana", club: "West Ham" });
  assert.equal(linkValue(rob, other), 1);
});

test("every category is passed through", () => {
  for (const c of ["BRONZE", "SILVER", "GOLD", "TOTW", "THUNDERSTRUCK", "UCL", "HERO", "ICON", "WINTER", "SCREAM", "HALL", "UNLEASHED"] as const) {
    assert.equal(toCardViewData({ ...base, category: c }).card_category, c);
  }
});

test("holo flag is passed through; missing image becomes null", () => {
  const v = toCardViewData({ ...base, isHolo: true });
  assert.equal(v.is_holo, true);
  assert.equal(v.avatar_url, null);
});

test("Icons: club and league that just repeat ICON are hidden, country stays", () => {
  const v = toCardViewData({ ...base, category: "ICON", country: "Brazil", club: "ICON", league: "ICON" });
  assert.equal(v.country, "Brazil");
  assert.equal(v.club, null);
  assert.equal(v.league, null);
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
  assert.equal(toCardViewData({ ...base, imageUrl: "/cards/x.png" }).avatar_url, "/cards/x.png");
});

test("unknown category falls back to BRONZE instead of crashing a grid", () => {
  const v = toCardViewData({ ...base, category: "WEIRD" as unknown as CardLike["category"] });
  assert.equal(v.card_category, "BRONZE");
});

test("sponsor spellings of a league get the same name as the club-based one", () => {
  const base = { id: "x", playerName: "X", category: "GOLD" as const, isHolo: false, ovr: 80, positions: ["ST"] };
  const league = (value: string) => toCardViewData({ ...base, club: "Galatasaray", league: value }).league;
  assert.equal(league("Trendyol Süper Lig"), "Süper Lig");
  assert.equal(league("LALIGA EA SPORTS"), "LaLiga");
  assert.equal(league("Serie A Enilive"), "Serie A");
  assert.equal(league("Ligue 1 McDonald's"), "Ligue 1");
  assert.equal(league("EFL Championship"), "EFL Championship");
});
