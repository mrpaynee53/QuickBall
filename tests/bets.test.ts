import { test } from "node:test";
import assert from "node:assert/strict";
import { allowedPicks, matchOdds, parseStake, payoutFor } from "../src/server/modules/bets/bet-logic.ts";
import type { MatchTeam } from "../src/engine/match/index.ts";

const POS = ["GK", "LB", "CB", "CB", "RB", "CM", "CM", "CM", "LW", "ST", "RW"] as const;
const team = (n: string, rating: number): MatchTeam => ({ name: n, starters: POS.map((position, i) => ({ id: n + i, name: n + i, position, rating })), bench: [] });

test("a player in the match can only back their own win", () => {
  assert.deepEqual(allowedPicks("away"), ["away"]);
  assert.deepEqual(allowedPicks(null), ["home", "draw", "away"]);
});
test("stake is a whole number from 100 to 50,000; payout rounds down", () => {
  assert.equal(parseStake(50_000), 50_000);
  for (const bad of [99, 50_001, 100.5, "500", -100]) assert.equal(parseStake(bad), null);
  assert.equal(payoutFor(101, 250), 252);
});
test("throwing a match with a weak squad earns nothing on the opponent", () => {
  const even = matchOdds("a", team("H", 80), team("A", 80));
  const thrown = matchOdds("b", team("H", 40), team("A", 90));
  assert.ok(even.home > 200 && even.home < 300 && even.draw > 300);
  assert.ok(thrown.away <= 101 && thrown.home === 2000);
});
