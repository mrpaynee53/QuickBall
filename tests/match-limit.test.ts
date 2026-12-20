import { test } from "node:test";
import assert from "node:assert/strict";
import { DAILY_FRIEND_MATCH_LIMIT, canStartFriendMatch, friendMatchLimitStatus } from "../src/server/modules/matches/match-limit.ts";

test("limit is 5", () => {
  assert.equal(DAILY_FRIEND_MATCH_LIMIT, 5);
});
test("status: 0 to 4 played is open, 5 or more is reached, never negative", () => {
  assert.deepEqual(friendMatchLimitStatus(0), { used: 0, limit: 5, remaining: 5, reached: false });
  assert.deepEqual(friendMatchLimitStatus(4), { used: 4, limit: 5, remaining: 1, reached: false });
  assert.equal(friendMatchLimitStatus(5).reached, true);
  assert.equal(friendMatchLimitStatus(7).remaining, 0);
  assert.equal(friendMatchLimitStatus(-2).used, 0);
});
test("both players need a free slot", () => {
  assert.deepEqual(canStartFriendMatch(0, 0), { ok: true });
  assert.deepEqual(canStartFriendMatch(4, 4), { ok: true });
  const host = canStartFriendMatch(5, 0);
  assert.equal(host.ok, false);
  if (!host.ok) assert.equal(host.who, "host");
  const guest = canStartFriendMatch(2, 5);
  assert.equal(guest.ok, false);
  if (!guest.ok) assert.equal(guest.who, "guest");
});
