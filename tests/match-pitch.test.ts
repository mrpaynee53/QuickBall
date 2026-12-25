import { test } from "node:test";
import assert from "node:assert/strict";
import { simulateMatch } from "../src/engine/match/index.ts";
import type { MatchTeam, Position } from "../src/engine/match/types.ts";
import { eventTimes, REPLAY_TOTAL_MS } from "../src/components/matches/replay-logic.ts";
import { frameAt, KICKOFF_OPEN_MS, KICKOFF_WHISTLE_MS, PITCH_H, PITCH_W, WALK_STOP_MS, walkOffFrame } from "../src/components/matches/pitch-logic.ts";

const POSITIONS: Position[] = ["GK", "LB", "CB", "CB", "RB", "CM", "CM", "CM", "LW", "ST", "RW"];
const team = (tag: string): MatchTeam => ({
  name: tag,
  starters: POSITIONS.map((position, i) => ({ id: `${tag}${i}`, name: `${tag}${i}`, position, rating: 75 })),
  bench: POSITIONS.slice(6).map((position, i) => ({ id: `${tag}b${i}`, name: `${tag}b${i}`, position, rating: 80 })),
});
const lineups = { home: team("h"), away: team("a") };

test("replay is at most 3 minutes and times never go backwards", () => {
  assert.ok(REPLAY_TOTAL_MS > 60_000 && REPLAY_TOTAL_MS <= 180_000);
  const times = eventTimes(simulateMatch({ seed: 1, ...lineups }).events);
  assert.equal(times.at(-1), REPLAY_TOTAL_MS);
  times.forEach((t, i) => assert.ok(i === 0 || t >= times[i - 1]));
});

test("every frame of many matches is drawable and repeatable", () => {
  for (let seed = 0; seed < 60; seed++) {
    const { events } = simulateMatch({ seed, ...lineups });
    const times = eventTimes(events);
    for (let ms = 0; ms <= REPLAY_TOTAL_MS; ms += 250) {
      const f = frameAt(lineups, events, times, ms);
      assert.ok(Number.isFinite(f.ball.x) && Number.isFinite(f.ball.y));
      assert.ok(f.dots.length <= 22 && f.dots.length >= 14);
      assert.equal(new Set(f.dots.map((d) => d.id)).size, f.dots.length);
      for (const d of f.dots) assert.ok(d.x >= 0 && d.x <= PITCH_W && d.y >= 0 && d.y <= PITCH_H);
    }
    assert.deepEqual(frameAt(lineups, events, times, 30_000), frameAt(lineups, events, times, 30_000));
  }
});

test("the ball is in the right goal when a goal appears", () => {
  let goals = 0;
  for (let seed = 0; seed < 40; seed++) {
    const { events } = simulateMatch({ seed, ...lineups });
    const times = eventTimes(events);
    events.forEach((e, i) => {
      if (e.type !== "goal") return;
      // Two shots at the same instant cannot both be drawn.
      if (events.some((x, j) => j !== i && times[j] === times[i] && ["goal", "save", "miss", "post", "penalty_miss"].includes(x.type))) return;
      const f = frameAt(lineups, events, times, times[i]);
      assert.ok(e.team === "home" ? f.ball.x > PITCH_W : f.ball.x < 0);
      assert.equal(f.banner, "GOL!");
      goals++;
    });
  }
  assert.ok(goals > 20);
});

test("play restarts from the centre spot after a goal", () => {
  let checked = 0;
  for (let seed = 0; seed < 40; seed++) {
    const { events } = simulateMatch({ seed, ...lineups });
    const times = eventTimes(events);
    events.forEach((e, i) => {
      const at = times[i] + 2800;
      // Only goals with nothing else happening during the restart.
      if (e.type !== "goal" || at >= REPLAY_TOTAL_MS || events.some((_, j) => j > i && times[j] <= at + 100)) return;
      const f = frameAt(lineups, events, times, at);
      assert.deepEqual(f.ball, { x: PITCH_W / 2, y: PITCH_H / 2 });
      checked++;
    });
  }
  assert.ok(checked > 10);
});

test("the match opens with a still line-up and a kickoff from the centre spot", () => {
  for (let seed = 0; seed < 40; seed++) {
    const { events } = simulateMatch({ seed, ...lineups });
    const times = eventTimes(events);
    const first = frameAt(lineups, events, times, 0);
    assert.deepEqual(first.ball, { x: PITCH_W / 2, y: PITCH_H / 2 });
    for (const d of first.dots) assert.ok(d.side === "home" ? d.x <= PITCH_W / 2 : d.x >= PITCH_W / 2);
    assert.deepEqual(frameAt(lineups, events, times, KICKOFF_WHISTLE_MS).dots, first.dots);
    assert.notDeepEqual(frameAt(lineups, events, times, KICKOFF_OPEN_MS - 200).ball, first.ball);
  }
});

test("at full time the players stop, walk to the tunnel and leave an empty pitch", () => {
  const { events } = simulateMatch({ seed: 3, ...lineups });
  const times = eventTimes(events);
  const last = frameAt(lineups, events, times, REPLAY_TOTAL_MS);
  assert.deepEqual(walkOffFrame(last, 0).dots, last.dots);
  assert.deepEqual(walkOffFrame(last, WALK_STOP_MS).dots, last.dots);
  let count = last.dots.length;
  for (let ms = 0; ms <= 20_000; ms += 100) {
    const f = walkOffFrame(last, ms);
    assert.ok(f.dots.length <= count);
    count = f.dots.length;
  }
  assert.equal(count, 0);
  assert.equal(walkOffFrame(last, 20_000).ball, null);
});

test("a save shows a diving keeper and a burst; quiet play shows nothing", () => {
  let saves = 0;
  for (let seed = 0; seed < 40; seed++) {
    const { events } = simulateMatch({ seed, ...lineups });
    const times = eventTimes(events);
    assert.equal(frameAt(lineups, events, times, 0).shot, null);
    events.forEach((e, i) => {
      if (e.type !== "save" || times.some((t, j) => j !== i && Math.abs(t - times[i]) < 1000)) return;
      const after = frameAt(lineups, events, times, times[i] + 100).shot;
      assert.equal(after?.keeper, e.keeperId);
      assert.ok(after?.save !== null);
      assert.ok(frameAt(lineups, events, times, times[i] - 50).shot?.from);
      saves++;
    });
  }
  assert.ok(saves > 20);
});
