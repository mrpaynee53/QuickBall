import { test } from "node:test";
import assert from "node:assert/strict";
import { REPLAY_TOTAL_MS, eventClocks, eventTimes, minuteAt, minuteLabel, scoreAfter, scorers } from "../src/components/matches/replay-logic.ts";

type E = Parameters<typeof scoreAfter>[0][number];
const events: E[] = [
  { minute: 0, extra: 0, type: "kickoff" },
  { minute: 12, extra: 0, type: "goal", team: "home", score: { home: 1, away: 0 } },
  { minute: 45, extra: 2, type: "foul", team: "away" },
  { minute: 45, extra: 2, type: "halftime" },
  { minute: 46, extra: 0, type: "corner", team: "away" },
  { minute: 70, extra: 0, type: "goal", team: "away", score: { home: 1, away: 1 } },
  { minute: 90, extra: 3, type: "fulltime", score: { home: 1, away: 1 } },
];

test("clocks never go backwards and stoppage time comes before the second half", () => {
  const clocks = eventClocks(events);
  for (let i = 1; i < clocks.length; i++) assert.ok(clocks[i] >= clocks[i - 1]);
  assert.equal(clocks[3], 47); // halftime = 45+2
  assert.equal(clocks[4], 48); // minute 46 of the second half
  assert.equal(clocks[6], 95); // 2 + 90 + 3
});

test("times run from 0 to the total replay length", () => {
  const times = eventTimes(events);
  assert.equal(times[0], 0);
  assert.equal(times[times.length - 1], REPLAY_TOTAL_MS);
});

test("an empty or all-zero log does not divide by zero", () => {
  assert.deepEqual(eventTimes([]), []);
  assert.deepEqual(eventTimes([{ minute: 0, extra: 0, type: "kickoff" }]), [0]);
});

test("scoreAfter follows the goal events", () => {
  assert.deepEqual(scoreAfter(events, 0), { home: 0, away: 0 });
  assert.deepEqual(scoreAfter(events, 2), { home: 1, away: 0 });
  assert.deepEqual(scoreAfter(events, 6), { home: 1, away: 1 });
});

test("minuteLabel and scorers", () => {
  assert.equal(minuteLabel({ minute: 45, extra: 2 }), "45+2'");
  assert.equal(minuteLabel({ minute: 12, extra: 0 }), "12'");
  const evs: E[] = [
    { minute: 12, extra: 0, type: "goal", team: "home", playerId: "a", score: { home: 1, away: 0 } },
    { minute: 30, extra: 0, type: "goal", team: "away", playerId: "b", score: { home: 1, away: 1 } },
    { minute: 45, extra: 1, type: "goal", team: "home", playerId: "a", score: { home: 2, away: 1 } },
  ];
  assert.deepEqual(scorers(evs, 3, "home"), [{ playerId: "a", minutes: ["12'", "45+1'"] }]);
  assert.deepEqual(scorers(evs, 3, "away"), [{ playerId: "b", minutes: ["30'"] }]);
  assert.deepEqual(scorers(evs, 1, "away"), []); // goals not shown yet are not listed
});

test("the running clock ticks forward through every minute", () => {
  assert.equal(minuteAt(events, 0), "0'");
  assert.equal(minuteAt(events, REPLAY_TOTAL_MS), "90+3'");
  const seen = new Set<string>();
  for (let ms = 0; ms <= REPLAY_TOTAL_MS; ms += 100) seen.add(minuteAt(events, ms));
  assert.equal(seen.size, 96); // 0', 1'-45+2', 46'-90+3'
});
