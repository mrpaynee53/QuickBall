import { test } from "node:test";
import assert from "node:assert/strict";
import { BOT_LEVEL_RATING, buildBotTeam } from "../src/server/modules/matches/bot-team.ts";

for (const level of ["easy", "medium", "hard"] as const) {
  test(`bot team (${level}) satisfies the match engine's input rules`, () => {
    const t = buildBotTeam(level);
    assert.equal(t.starters.length, 11);
    assert.equal(t.starters.filter((p) => p.position === "GK").length, 1);
    assert.ok(t.bench.length <= 5);
    const ids = [...t.starters, ...t.bench].map((p) => p.id);
    assert.equal(new Set(ids).size, ids.length);
    for (const p of [...t.starters, ...t.bench]) {
      assert.equal(p.rating, BOT_LEVEL_RATING[level]);
      assert.ok(p.rating >= 1 && p.rating <= 120);
    }
  });
}

test("levels are ordered easy < medium < hard", () => {
  assert.ok(BOT_LEVEL_RATING.easy < BOT_LEVEL_RATING.medium);
  assert.ok(BOT_LEVEL_RATING.medium < BOT_LEVEL_RATING.hard);
});
