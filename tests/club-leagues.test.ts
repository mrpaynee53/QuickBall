import { test } from "node:test";
import assert from "node:assert/strict";
import { KNOWN_CLUBS, clubsOfLeague, groupClubsByLeague, leagueOfClub } from "../src/server/modules/cards/club-leagues.ts";
import { parseMarketQuery, marketQueryString } from "../src/server/modules/market/market-query.ts";

test("club names and their other spellings map to the same league", () => {
  assert.equal(leagueOfClub("Man Utd"), "premier-league");
  assert.equal(leagueOfClub("Manchester United"), "premier-league");
  assert.equal(leagueOfClub("Real Madrid"), "laliga");
  assert.equal(leagueOfClub("Beşiktaş"), "super-lig");
  assert.equal(leagueOfClub("Lombardia FC"), "serie-a");
  assert.equal(leagueOfClub("Paris SG"), "ligue-1");
  assert.equal(leagueOfClub("FC Bayern München"), "bundesliga");
  assert.equal(leagueOfClub("ICON"), "icon");
});

test("an unlisted club is 'other', no club is null", () => {
  assert.equal(leagueOfClub("Al Nassr"), "other");
  assert.equal(leagueOfClub(""), null);
  assert.equal(leagueOfClub(null), null);
});

test("a club name is in exactly one league list", () => {
  const seen = new Set<string>();
  for (const l of ["super-lig", "premier-league", "laliga", "serie-a", "ligue-1", "bundesliga", "icon"] as const) {
    for (const c of clubsOfLeague(l)) {
      assert.ok(!seen.has(c), `${c} is listed twice`);
      seen.add(c);
    }
  }
  assert.equal(seen.size, KNOWN_CLUBS.length);
});

test("grouping: sorted, unknown/unlisted dropped, unlisted clubs go to other", () => {
  const g = groupClubsByLeague(["Galatasaray", "Beşiktaş", "Unknown", "Unlisted", "Al Nassr", "ICON", "Arsenal", "Arsenal"]);
  assert.deepEqual(g["super-lig"], ["Beşiktaş", "Galatasaray"]);
  assert.deepEqual(g["premier-league"], ["Arsenal"]);
  assert.deepEqual(g.other, ["Al Nassr"]);
  assert.deepEqual(g.icon, ["ICON"]);
  assert.deepEqual(g.laliga, []);
});

test("market query: league is read, a club decides its own league, junk ignored", () => {
  assert.equal(parseMarketQuery({ league: "laliga" }).league, "laliga");
  assert.equal(parseMarketQuery({ league: "nonsense" }).league, null);
  const f = parseMarketQuery({ league: "laliga", club: "Arsenal" });
  assert.equal(f.club, "Arsenal");
  assert.equal(f.league, "premier-league");
  assert.equal(marketQueryString(parseMarketQuery({ league: "serie-a", club: "Juventus" }), 1), "?club=Juventus&league=serie-a");
});
