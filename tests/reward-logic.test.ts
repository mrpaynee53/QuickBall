import { test } from "node:test";
import assert from "node:assert/strict";
import { DRAW_REWARD_COINS, WIN_REWARDS, encodeReward, pickWinReward, rewardLabel, rewardsFor } from "../src/server/modules/matches/reward-logic.ts";

test("the table is exactly the owner's: 55 coin, 30 Gold, 10 Special, 5 Icons", () => {
  assert.deepEqual(WIN_REWARDS.map((r) => r.weight), [55, 30, 10, 5]);
  assert.equal(WIN_REWARDS.reduce((s, r) => s + r.weight, 0), 100);
  assert.deepEqual(WIN_REWARDS[0].reward, { kind: "COIN", amount: 10_000 });
});

test("pickWinReward follows the table at every boundary", () => {
  const at = (n: number) => encodeReward(pickWinReward(() => n));
  assert.equal(at(0), "COIN:10000");
  assert.equal(at(54), "COIN:10000");
  assert.equal(at(55), "PACK:GOLD");
  assert.equal(at(84), "PACK:GOLD");
  assert.equal(at(85), "PACK:SPECIAL");
  assert.equal(at(94), "PACK:SPECIAL");
  assert.equal(at(95), "PACK:ICONS");
  assert.equal(at(99), "PACK:ICONS");
});

test("over many random draws the shares are close to 55/30/10/5", () => {
  const N = 200_000;
  const counts: Record<string, number> = {};
  for (let i = 0; i < N; i++) {
    const k = encodeReward(pickWinReward((max) => Math.floor(Math.random() * max)));
    counts[k] = (counts[k] ?? 0) + 1;
  }
  const share = (k: string) => ((counts[k] ?? 0) / N) * 100;
  assert.ok(Math.abs(share("COIN:10000") - 55) < 1);
  assert.ok(Math.abs(share("PACK:GOLD") - 30) < 1);
  assert.ok(Math.abs(share("PACK:SPECIAL") - 10) < 1);
  assert.ok(Math.abs(share("PACK:ICONS") - 5) < 1);
});

test("win: only the winner is rewarded; draw: both get 5,000 coins; loss gets nothing", () => {
  assert.equal(rewardsFor("home", () => 0).away, null);
  assert.notEqual(rewardsFor("home", () => 0).home, null);
  assert.equal(rewardsFor("away", () => 0).home, null);
  assert.notEqual(rewardsFor("away", () => 0).away, null);
  const draw = rewardsFor("draw", () => 99);
  assert.deepEqual(draw.home, { kind: "COIN", amount: DRAW_REWARD_COINS });
  assert.deepEqual(draw.away, { kind: "COIN", amount: 5000 });
});

test("rewardLabel", () => {
  assert.equal(rewardLabel("COIN:5000"), `${(5000).toLocaleString("tr-TR")} coin`);
  assert.match(rewardLabel("PACK:ICONS") ?? "", /^Icons Pack/);
  assert.equal(rewardLabel(null), null);
  assert.equal(rewardLabel("NOPE:1"), null);
  assert.equal(rewardLabel("COIN:abc"), null);
});
