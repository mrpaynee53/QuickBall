import { test } from "node:test";
import assert from "node:assert/strict";
import {
  INVITE_TTL_MS, minutesLeft, pairKey, parseFriendAction, parseMatchAction, parseSearchQuery, resultFor,
} from "../src/server/modules/social/social-logic.ts";

test("pairKey is the same in both directions", () => {
  assert.equal(pairKey("a", "b"), pairKey("b", "a"));
  assert.notEqual(pairKey("a", "b"), pairKey("a", "c"));
});

test("parseSearchQuery accepts username-like text only", () => {
  assert.equal(parseSearchQuery("  Ali_9 "), "ali_9");
  assert.equal(parseSearchQuery("ab"), null);
  assert.equal(parseSearchQuery("a".repeat(21)), null);
  assert.equal(parseSearchQuery("ali%"), null);
  assert.equal(parseSearchQuery("ali veli"), null);
  assert.equal(parseSearchQuery(42), null);
});

test("parseFriendAction", () => {
  assert.deepEqual(parseFriendAction({ action: "request", username: "ali" }), { action: "request", username: "ali" });
  assert.deepEqual(parseFriendAction({ action: "accept", friendshipId: "x1" }), { action: "accept", friendshipId: "x1" });
  assert.equal(parseFriendAction({ action: "accept" }), null);
  assert.equal(parseFriendAction({ action: "accept", friendshipId: "x".repeat(65) }), null);
  assert.equal(parseFriendAction({ action: "request", username: 5 }), null);
  assert.equal(parseFriendAction({ action: "hack", friendshipId: "x" }), null);
  assert.equal(parseFriendAction(null), null);
});

test("parseMatchAction", () => {
  assert.deepEqual(parseMatchAction({ action: "invite", friendshipId: "f1" }), { action: "invite", friendshipId: "f1" });
  assert.deepEqual(parseMatchAction({ action: "decline", matchId: "m1" }), { action: "decline", matchId: "m1" });
  assert.equal(parseMatchAction({ action: "invite", matchId: "m1" }), null);
  assert.equal(parseMatchAction({ action: "accept" }), null);
  assert.equal(parseMatchAction({ action: "play", matchId: "m1" }), null);
  assert.deepEqual(parseMatchAction({ action: "bot", level: "hard" }), { action: "bot", level: "hard" });
  assert.equal(parseMatchAction({ action: "bot", level: "god" }), null);
  assert.equal(parseMatchAction({ action: "bot" }), null);
});

test("minutesLeft rounds up and never goes below 0", () => {
  const now = new Date("2026-01-01T12:00:00Z");
  assert.equal(minutesLeft(new Date(now.getTime() + INVITE_TTL_MS), now), 10);
  assert.equal(minutesLeft(new Date(now.getTime() + 61_000), now), 2);
  assert.equal(minutesLeft(new Date(now.getTime() - 5_000), now), 0);
});

test("resultFor looks at the match from one side", () => {
  assert.equal(resultFor("home", "home"), "win");
  assert.equal(resultFor("away", "home"), "loss");
  assert.equal(resultFor("away", "draw"), "draw");
  assert.equal(resultFor("home", null), "draw");
});
