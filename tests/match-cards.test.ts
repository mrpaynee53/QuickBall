import { test } from "node:test";
import assert from "node:assert/strict";
import { simulateMatch } from "../src/engine/match/index.ts";
import type { MatchEvent, MatchTeam, Position } from "../src/engine/match/index.ts";

const LAYOUT: Position[] = ["GK", "LB", "CB", "CB", "RB", "CM", "CM", "CM", "LW", "ST", "RW"];
const team = (name: string, rating: number): MatchTeam => ({
  name,
  starters: LAYOUT.map((position, i) => ({ id: `${name}-${i}`, name: `${name}${i}`, position, rating })),
  bench: (["CB", "CM", "ST"] as Position[]).map((position, i) => ({ id: `${name}-b${i}`, name: `${name}b${i}`, position, rating: rating + 3 })),
});

const matches = Array.from({ length: 400 }, (_, i) => simulateMatch({ seed: `cards-${i}`, home: team("H", 75), away: team("A", 75) }));
const all = matches.flatMap((m) => m.events);
const count = (type: MatchEvent["type"]) => all.filter((e) => e.type === type).length;

test("yellow and red cards are produced at about the approved rates", () => {
  const yellowsPerMatch = count("yellow_card") / matches.length;
  const foulsPerMatch = count("foul") / matches.length;
  assert.ok(count("red_card") > 0, "no red card in 400 matches");
  assert.ok(yellowsPerMatch > 1.5 && yellowsPerMatch < 4.5, `yellows per match ${yellowsPerMatch}`);
  assert.ok(Math.abs(count("yellow_card") / count("foul") - 0.15) < 0.03, "yellow share of fouls is not near 15%");
  assert.ok(foulsPerMatch > 10);
});

test("a second yellow card is immediately followed by a red card for the same player", () => {
  let second = 0;
  for (const m of matches) {
    const yellows = new Map<string, number>();
    m.events.forEach((e, i) => {
      if (e.type !== "yellow_card" || !e.playerId) return;
      const n = (yellows.get(e.playerId) ?? 0) + 1;
      yellows.set(e.playerId, n);
      if (n === 2) {
        second++;
        const next = m.events[i + 1];
        assert.equal(next?.type, "red_card");
        assert.equal(next?.playerId, e.playerId);
      }
    });
  }
  assert.ok(second > 0, "no second yellow card in 400 matches");
});

test("a sent-off player takes no further part in the match", () => {
  for (const m of matches) {
    const off = new Map<string, number>();
    m.events.forEach((e, i) => {
      if (e.type === "red_card" && e.playerId && !off.has(e.playerId)) off.set(e.playerId, i);
    });
    m.events.forEach((e, i) => {
      for (const id of [e.playerId, e.assistId, e.keeperId]) {
        const at = id ? off.get(id) : undefined;
        if (at !== undefined && i > at) assert.fail(`${id} appears after his red card`);
      }
    });
  }
});

test("a team is never reduced below 7 players and the goalkeeper is never carded", () => {
  for (const m of matches) {
    for (const side of ["home", "away"] as const) {
      assert.ok(m.events.filter((e) => e.type === "red_card" && e.team === side).length <= 4);
    }
    assert.ok(!m.events.some((e) => (e.type === "yellow_card" || e.type === "red_card") && e.playerId?.endsWith("-0")));
  }
});

test("the same seed still gives the same match", () => {
  const a = simulateMatch({ seed: "same", home: team("H", 80), away: team("A", 70) });
  const b = simulateMatch({ seed: "same", home: team("H", 80), away: team("A", 70) });
  assert.deepEqual(a.events, b.events);
});
