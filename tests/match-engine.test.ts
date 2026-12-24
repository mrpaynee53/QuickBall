import { test } from "node:test";
import assert from "node:assert/strict";
import { simulateMatch } from "../src/engine/match/index.ts";
import type { MatchEvent, MatchPlayer, MatchResult, MatchTeam, Position } from "../src/engine/match/index.ts";

const FORMATION: Position[] = ["GK", "LB", "CB", "CB", "RB", "CM", "CM", "CM", "LW", "ST", "RW"];

function team(name: string, rating: number, opts: { gk?: number; bench?: MatchPlayer[] } = {}): MatchTeam {
  return {
    name,
    starters: FORMATION.map((position, i) => ({
      id: `${name}-s${i}`,
      name: `${name} ${i}`,
      position,
      rating: position === "GK" ? (opts.gk ?? rating) : rating,
    })),
    bench: opts.bench ?? [],
  };
}

function bench(name: string, rating: number): MatchPlayer[] {
  const positions: Position[] = ["GK", "CB", "CM", "ST", "LW"];
  return positions.map((position, i) => ({ id: `${name}-b${i}`, name: `${name} sub ${i}`, position, rating }));
}

function series(n: number, home: MatchTeam, away: MatchTeam, label: string) {
  let homeWins = 0, awayWins = 0, draws = 0, goals = 0, homeGoals = 0, awayGoals = 0;
  for (let i = 0; i < n; i++) {
    const r = simulateMatch({ seed: `${label}-${i}`, home, away });
    if (r.winner === "home") homeWins++;
    else if (r.winner === "away") awayWins++;
    else draws++;
    goals += r.score.home + r.score.away;
    homeGoals += r.score.home;
    awayGoals += r.score.away;
  }
  return {
    homeWin: homeWins / n, awayWin: awayWins / n, draw: draws / n,
    goalsPerMatch: goals / n, homeGoals: homeGoals / n, awayGoals: awayGoals / n,
  };
}

/** Substitutions that were not forced by an injury. */
const planned = (r: MatchResult): MatchEvent[] => r.events.filter((e, i) => e.type === "substitution" && r.events[i - 1]?.type !== "injury");

const orderKey = (e: MatchEvent): number => e.minute + e.extra / 10;

test("same seed and input give exactly the same match; other seeds differ", () => {
  const a = simulateMatch({ seed: "abc", home: team("H", 80), away: team("A", 80) });
  const b = simulateMatch({ seed: "abc", home: team("H", 80), away: team("A", 80) });
  assert.deepEqual(a, b);
  const scores = new Set<string>();
  const logs = new Set<string>();
  for (let i = 0; i < 10; i++) {
    const r = simulateMatch({ seed: i, home: team("H", 80), away: team("A", 80) });
    scores.add(`${r.score.home}-${r.score.away}`);
    logs.add(JSON.stringify(r.events));
  }
  assert.ok(logs.size > 1);
  assert.ok(scores.size > 1);
});

test("the input is never modified", () => {
  const input = { seed: 5, home: team("H", 80, { bench: bench("H", 90) }), away: team("A", 80, { bench: bench("A", 90) }) };
  const before = JSON.stringify(input);
  simulateMatch(input);
  assert.equal(JSON.stringify(input), before);
});

test("result is consistent: score, stats, events, order", () => {
  for (let i = 0; i < 200; i++) {
    const r: MatchResult = simulateMatch({ seed: `c${i}`, home: team("H", 78), away: team("A", 82) });
    const goalsOf = (side: "home" | "away") => r.events.filter((e) => e.type === "goal" && e.team === side).length;
    assert.equal(goalsOf("home"), r.score.home);
    assert.equal(goalsOf("away"), r.score.away);
    assert.equal(r.stats.home.goals, r.score.home);
    assert.equal(r.stats.away.goals, r.score.away);
    assert.equal(r.stats.home.possession + r.stats.away.possession, 100);
    for (const s of ["home", "away"] as const) {
      const st = r.stats[s];
      const shotEvents = r.events.filter((e) => ["goal", "save", "miss", "post", "penalty_miss"].includes(e.type) && e.team === s).length;
      assert.equal(st.shots, shotEvents);
      assert.ok(st.shots >= st.shotsOnTarget && st.shotsOnTarget >= st.goals);
      assert.equal(st.shotsOnTarget, r.events.filter((e) => (e.type === "goal" || e.type === "save") && e.team === s).length);
    }
    // a save belongs to the shooter's team and is counted for the other keeper
    assert.equal(r.stats.home.saves, r.events.filter((e) => e.type === "save" && e.team === "away").length);
    assert.equal(r.events[0].type, "kickoff");
    assert.equal(r.events.filter((e) => e.type === "halftime").length, 1);
    assert.equal(r.events.at(-1)?.type, "fulltime");
    assert.deepEqual(r.events.at(-1)?.score, r.score);
    for (let k = 1; k < r.events.length; k++) assert.ok(orderKey(r.events[k]) >= orderKey(r.events[k - 1]), `event ${k}`);
    const lastGoalScore = [...r.events].reverse().find((e) => e.type === "goal")?.score;
    if (lastGoalScore) assert.deepEqual(lastGoalScore, r.score);
    assert.ok(r.events.every((e) => e.minute >= 0 && e.minute <= 90 && e.extra >= 0 && e.extra <= 5));
  }
});

test("a goal never has the scorer as his own assist; the assist is an outfield teammate", () => {
  for (let i = 0; i < 300; i++) {
    const r = simulateMatch({ seed: `as${i}`, home: team("H", 80), away: team("A", 80) });
    for (const e of r.events.filter((x) => x.type === "goal" && x.assistId)) {
      assert.notEqual(e.assistId, e.playerId);
      assert.ok(e.assistId!.startsWith(e.team === "home" ? "H-" : "A-"));
      assert.notEqual(e.assistId, `${e.team === "home" ? "H" : "A"}-s0`); // the goalkeeper
    }
  }
});

test("invalid teams are rejected", () => {
  const ok = team("H", 80);
  const run = (home: MatchTeam) => () => simulateMatch({ seed: 1, home, away: team("A", 80) });
  assert.throws(run({ ...ok, starters: ok.starters.slice(1) }), RangeError);
  assert.throws(run({ ...ok, starters: ok.starters.map((p, i) => (i === 1 ? { ...p, position: "GK" as const } : p)) }), RangeError);
  assert.throws(run({ ...ok, starters: ok.starters.map((p) => (p.position === "GK" ? { ...p, position: "CB" as const } : p)) }), RangeError);
  assert.throws(run({ ...ok, bench: [...bench("H", 70), ...bench("X", 70)] }), RangeError);
  assert.throws(run({ ...ok, starters: ok.starters.map((p, i) => (i === 2 ? { ...p, rating: Number.NaN } : p)) }), RangeError);
  assert.throws(run({ ...ok, starters: ok.starters.map((p, i) => (i === 2 ? { ...p, id: ok.starters[3].id } : p)) }), RangeError);
});

test("balance: two equal teams -> symmetric, 2.4-3.4 goals, 18-30% draws", () => {
  const s = series(3000, team("H", 80), team("A", 80), "eq");
  assert.ok(s.goalsPerMatch > 2.4 && s.goalsPerMatch < 3.4, `goals ${s.goalsPerMatch}`);
  assert.ok(Math.abs(s.homeWin - s.awayWin) < 0.05, `home ${s.homeWin} away ${s.awayWin}`);
  assert.ok(s.draw > 0.18 && s.draw < 0.3, `draw ${s.draw}`);
});

test("a stronger team usually wins, a weaker team still can (never guaranteed)", () => {
  const s = series(3000, team("H", 85), team("A", 75), "gap10");
  assert.ok(s.homeWin > 0.62 && s.homeWin < 0.88, `stronger ${s.homeWin}`);
  assert.ok(s.awayWin > 0.04, `weaker ${s.awayWin}`);
  const far = series(3000, team("H", 90), team("A", 70), "gap20");
  assert.ok(far.awayWin > 0, "even a 20 point underdog wins sometimes");
});

test("win chance grows with the rating gap", () => {
  const g3 = series(3000, team("H", 83), team("A", 80), "g3").homeWin;
  const g8 = series(3000, team("H", 88), team("A", 80), "g8").homeWin;
  const g16 = series(3000, team("H", 96), team("A", 80), "g16").homeWin;
  assert.ok(g3 < g8 && g8 < g16, `${g3} ${g8} ${g16}`);
});

test("the goalkeeper matters: a better keeper concedes fewer goals", () => {
  const s = series(3000, team("H", 80, { gk: 90 }), team("A", 80, { gk: 60 }), "gk");
  assert.ok(s.awayGoals < s.homeGoals, `conceded by good keeper ${s.awayGoals}, by weak keeper ${s.homeGoals}`);
  assert.ok(s.homeWin > s.awayWin + 0.1);
});

test("an attack-heavy side scores more and a strong defence concedes less", () => {
  const strikers = (rating: number): MatchTeam => {
    const t = team("H", 78);
    return { ...t, starters: t.starters.map((p) => (["LW", "ST", "RW"].includes(p.position) ? { ...p, rating } : p)) };
  };
  const back = (rating: number): MatchTeam => {
    const t = team("A", 78);
    return { ...t, starters: t.starters.map((p) => (["LB", "CB", "RB"].includes(p.position) ? { ...p, rating } : p)) };
  };
  const strongAttack = series(2500, strikers(90), team("A", 78), "atk");
  const weakAttack = series(2500, strikers(66), team("A", 78), "atk2");
  assert.ok(strongAttack.homeGoals > weakAttack.homeGoals + 0.4);
  const strongDefence = series(2500, team("H", 78), back(90), "def");
  const weakDefence = series(2500, team("H", 78), back(66), "def2");
  assert.ok(strongDefence.homeGoals < weakDefence.homeGoals - 0.3);
});

test("bench players do not count for strength; the engine gives no bench bonus itself", () => {
  const plain = simulateMatch({ seed: 1, home: team("H", 70), away: team("A", 70) });
  const withBench = simulateMatch({ seed: 1, home: team("H", 70, { bench: bench("H", 99) }), away: team("A", 70) });
  assert.deepEqual(plain.strength.home, withBench.strength.home);
  assert.equal(withBench.strength.home.overall, 70);

  // even a much weaker bench comes on: the change does not cost strength
  let changes = 0;
  for (let i = 0; i < 100; i++) {
    changes += planned(simulateMatch({ seed: `wb${i}`, home: team("H", 80, { bench: bench("H", 60) }), away: team("A", 80) })).length;
  }
  assert.ok(changes > 250);
});

test("substitutions: at most 3, bench in / starter out, never a goalkeeper, off-pitch players are silent", () => {
  let matchesWithSub = 0;
  for (let i = 0; i < 300; i++) {
    const r = simulateMatch({ seed: `sub${i}`, home: team("H", 70, { bench: bench("H", 85) }), away: team("A", 70) });
    const subs = r.events.filter((e) => e.type === "substitution");
    assert.ok(subs.length <= 3);
    assert.equal(r.substitutions.home, subs.length);
    assert.equal(r.substitutions.away, 0);
    if (subs.length > 0) matchesWithSub++;
    const off = new Set<string>();
    const on = new Set<string>();
    for (const e of r.events) {
      if (e.type === "substitution") {
        assert.ok(e.playerId!.startsWith("H-b"), "comes from the bench");
        if (planned(r).includes(e)) assert.ok(e.outId!.startsWith("H-s"), "a starter goes off");
        assert.notEqual(e.outId, "H-s0", "the goalkeeper is never replaced");
        assert.ok(!e.playerId!.endsWith("b0"), "the substitute goalkeeper never comes on for an outfield player");
        if (planned(r).includes(e)) assert.ok(e.minute >= 70 && e.minute <= 84 && e.extra === 0);
        off.add(e.outId!);
        on.add(e.playerId!);
        continue;
      }
      if (e.playerId && ["goal", "save", "miss", "post", "foul", "offside"].includes(e.type)) {
        assert.ok(!off.has(e.playerId), `${e.playerId} played after being substituted`);
        if (e.playerId.startsWith("H-b")) assert.ok(on.has(e.playerId), "a bench player played before coming on");
      }
      if (e.assistId) {
        assert.ok(!off.has(e.assistId));
        if (e.assistId.startsWith("H-b")) assert.ok(on.has(e.assistId));
      }
    }
  }
  assert.ok(matchesWithSub > 250, `substitutions happened in ${matchesWithSub} of 300 matches`);
});

test("a substitute plays with the rating of the player he replaced: the bench rating changes nothing", () => {
  for (let i = 0; i < 200; i++) {
    const run = (rating: number) => simulateMatch({ seed: `same${i}`, home: team("H", 80, { bench: bench("H", rating) }), away: team("A", 80) });
    assert.deepEqual(run(50).score, run(99).score);
  }
});

test("penalties and injuries happen, at a believable rate, and an injured player plays no further part", () => {
  let penalties = 0, injuries = 0;
  for (let i = 0; i < 2000; i++) {
    const r = simulateMatch({ seed: `pi${i}`, home: team("H", 80, { bench: bench("H", 70) }), away: team("A", 80) });
    const hurt = new Set<string>();
    for (const e of r.events) {
      if (e.type === "penalty") penalties++;
      if (e.type === "injury") { injuries++; hurt.add(e.playerId!); continue; }
      if (e.type !== "substitution" && e.playerId) assert.ok(!hurt.has(e.playerId), "an injured player came back");
    }
  }
  assert.ok(penalties > 300 && penalties < 900, `penalties in 2000 matches: ${penalties}`);
  assert.ok(injuries > 200 && injuries < 800, `injuries in 2000 matches: ${injuries}`);
});
