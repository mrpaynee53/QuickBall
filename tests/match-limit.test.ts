import { test } from "node:test";
import assert from "node:assert/strict";
import { REWARDED_FRIEND_MATCHES_PER_DAY, isRewardedMatch } from "../src/server/modules/matches/match-limit.ts";

test("the first 5 friend matches of the day are rewarded, later ones are not", () => {
  assert.equal(REWARDED_FRIEND_MATCHES_PER_DAY, 5);
  assert.equal(isRewardedMatch(0), true);
  assert.equal(isRewardedMatch(4), true);
  assert.equal(isRewardedMatch(5), false);
  assert.equal(isRewardedMatch(40), false);
});
