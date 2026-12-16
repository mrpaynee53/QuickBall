import { test } from "node:test";
import assert from "node:assert/strict";
import { randomInt } from "node:crypto";
import { CLAIM_CONFIG, formatCountdown, getClaimStatus, parseClaimKind, pickClaimCardIds } from "../src/server/modules/claims/claim-rules.ts";

const T0 = new Date("2026-12-16T10:00:00Z");
const plus = (ms: number) => new Date(T0.getTime() + ms);

test("never claimed: ready", () => {
  assert.deepEqual(getClaimStatus("hourly", null, T0), { ready: true });
  assert.deepEqual(getClaimStatus("bulk", null, T0), { ready: true });
});
test("hourly: 1 ms early is rejected, exact boundary is ready", () => {
  const early = getClaimStatus("hourly", T0, plus(CLAIM_CONFIG.hourly.cooldownMs - 1));
  assert.equal(early.ready, false);
  if (!early.ready) assert.equal(early.remainingMs, 1);
  assert.equal(getClaimStatus("hourly", T0, plus(CLAIM_CONFIG.hourly.cooldownMs)).ready, true);
});
test("bulk: 12 hours, 5 cards; hourly 1 card", () => {
  assert.equal(CLAIM_CONFIG.bulk.cooldownMs, 43_200_000);
  assert.equal(CLAIM_CONFIG.bulk.cardCount, 5);
  assert.equal(CLAIM_CONFIG.hourly.cardCount, 1);
  assert.equal(getClaimStatus("bulk", T0, plus(11 * 3_600_000)).ready, false);
  assert.equal(getClaimStatus("bulk", T0, plus(12 * 3_600_000)).ready, true);
});
test("hourly and bulk cooldowns are independent inputs", () => {
  assert.equal(getClaimStatus("hourly", T0, plus(3_600_000)).ready, true);
  assert.equal(getClaimStatus("bulk", T0, plus(3_600_000)).ready, false);
});
test("parseClaimKind accepts only hourly and bulk", () => {
  assert.equal(parseClaimKind("hourly"), "hourly");
  assert.equal(parseClaimKind("bulk"), "bulk");
  for (const bad of ["Hourly", "daily", "", null, undefined, 1, {}]) assert.equal(parseClaimKind(bad), null);
});
test("pick: right count, only pool ids, repeats allowed, empty pool throws", () => {
  const pool = ["a", "b", "c"];
  const r = pickClaimCardIds(pool, 5, randomInt);
  assert.equal(r.length, 5);
  assert.ok(r.every((id) => pool.includes(id)));
  assert.deepEqual(pickClaimCardIds(["x"], 5, randomInt), ["x", "x", "x", "x", "x"]);
  assert.throws(() => pickClaimCardIds([], 1, randomInt));
});
test("pick: roughly uniform, no rating weighting", () => {
  const pool = ["a", "b", "c", "d"];
  const counts = new Map<string, number>();
  for (const id of pickClaimCardIds(pool, 40_000, randomInt)) counts.set(id, (counts.get(id) ?? 0) + 1);
  for (const id of pool) assert.ok(Math.abs((counts.get(id) ?? 0) - 10_000) < 500);
});

test("formatCountdown: HH:MM:SS, rounds up, never negative", () => {
  assert.equal(formatCountdown(3_725_000), "01:02:05");
  assert.equal(formatCountdown(1), "00:00:01");
  assert.equal(formatCountdown(0), "00:00:00");
  assert.equal(formatCountdown(-5000), "00:00:00");
  assert.equal(formatCountdown(CLAIM_CONFIG.bulk.cooldownMs), "12:00:00");
});
