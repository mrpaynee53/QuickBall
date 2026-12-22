import { test } from "node:test";
import assert from "node:assert/strict";
import { BOT_TEAMS } from "../src/server/modules/matches/bot-teams.ts";
import {
  CAMPAIGN_RETRY_COOLDOWN_MS, botMatchTeam, chemistryBonus, isLevelUnlocked, levelCardRewardOvr, levelCoinReward,
  parseLevel, retryStatus, teamAverage,
} from "../src/server/modules/matches/campaign-logic.ts";
import { buildUserTeam, type SquadCopy } from "../src/server/modules/matches/user-team.ts";
import { commentary } from "../src/server/modules/matches/commentary.ts";
import { broadcastAt, totalTicks } from "../src/components/campaign/live-logic.ts";
import { lineOf, simulateMatch } from "../src/engine/match/index.ts";

test("50 levels, each a valid 4-4-2 sorted from weakest to strongest", () => {
  assert.equal(BOT_TEAMS.length, 50);
  assert.equal(new Set(BOT_TEAMS.map((t) => t.name)).size, 50);
  BOT_TEAMS.forEach((team, i) => {
    assert.equal(team.level, i + 1);
    const lines = { GK: 0, DEF: 0, MID: 0, ATT: 0 };
    for (const [position, , ovr] of team.players) {
      lines[lineOf(position)]++;
      assert.ok(ovr >= 1 && ovr <= 99);
    }
    assert.deepEqual(lines, { GK: 1, DEF: 4, MID: 4, ATT: 2 }, team.name);
    if (i > 0) assert.ok(teamAverage(team) >= teamAverage(BOT_TEAMS[i - 1]), `level ${i + 1} weaker than ${i}`);
  });
  const last = BOT_TEAMS[49].players.map((p) => p[1]).join("|");
  assert.match(last, /Owen/);
  assert.match(last, /Crespo/);
});

test("rewards match the approved table", () => {
  assert.equal(levelCoinReward(1), 10_000);
  assert.equal(levelCoinReward(50), 81_000);
  let sum = 0;
  for (let l = 1; l <= 50; l++) sum += levelCoinReward(l);
  assert.equal(sum, 2_275_000);
  assert.deepEqual([10, 20, 30, 40, 50].map(levelCardRewardOvr), [78, 82, 85, 88, 90]);
  assert.equal(levelCardRewardOvr(11), null);
});

test("level input, unlocking and the one hour wait", () => {
  for (const bad of [0, 51, 1.5, "1", null]) assert.equal(parseLevel(bad), null);
  assert.equal(parseLevel(50), 50);
  assert.ok(isLevelUnlocked(1, 0));
  assert.ok(isLevelUnlocked(3, 2));
  assert.ok(!isLevelUnlocked(4, 2));
  const last = new Date("2026-12-21T10:00:00Z");
  assert.deepEqual(retryStatus(null, last), { ready: true });
  assert.deepEqual(retryStatus(last, new Date(last.getTime() + CAMPAIGN_RETRY_COOLDOWN_MS - 1)), { ready: false, remainingMs: 1 });
  assert.deepEqual(retryStatus(last, new Date(last.getTime() + CAMPAIGN_RETRY_COOLDOWN_MS)), { ready: true });
});

const copy = (i: number, position: string, ovr = 80): SquadCopy => ({
  userCardId: `uc${i}`,
  card: { id: `c${i}`, playerName: `P${i}`, category: "GOLD", isHolo: false, ovr, positions: [position], country: "Türkiye", club: "Galatasaray", league: null },
});
const P433 = ["GK", "LB", "CB", "CB", "RB", "CM", "CM", "CM", "LW", "ST", "RW"];
const squad = (): SquadCopy[] => [...P433.map((p, i) => copy(i, p)), copy(11, "ST"), null, null, null, null];

test("user team: chemistry is added to ratings, bench included", () => {
  const r = buildUserTeam("Me", "4-3-3", squad());
  assert.ok(r.ok);
  assert.equal(r.chemistry, 100);
  assert.equal(r.team.starters.length, 11);
  assert.equal(r.team.bench.length, 1);
  assert.equal(r.team.starters[0].rating, 90);
  assert.equal(chemistryBonus(91), 9.1);
});

test("user team: an empty starter slot is refused", () => {
  const slots = squad();
  slots[9] = null;
  assert.equal(buildUserTeam("Me", "4-3-3", slots).ok, false);
});

test("bot teams get full chemistry and can be played", () => {
  assert.equal(botMatchTeam(1).starters[0].rating, BOT_TEAMS[0].players[0][2] + 10);
  const me = buildUserTeam("Me", "4-3-3", squad());
  assert.ok(me.ok);
  for (let level = 1; level <= 50; level++) {
    const result = simulateMatch({ seed: level, home: me.team, away: botMatchTeam(level) });
    const names = new Map([...me.team.starters, ...me.team.bench, ...botMatchTeam(level).starters].map((p) => [p.id, p.name]));
    const lines = commentary(result.events, names);
    assert.equal(lines.filter((l) => l.goal).length, result.score.home + result.score.away);
    assert.ok(lines.every((l) => !l.text.includes("?")), "unknown player name in commentary");
  }
});

test("higher levels are clearly harder, and the weakest level is not a sure win", () => {
  const me = buildUserTeam("Me", "4-3-3", squad());
  assert.ok(me.ok);
  const winRate = (level: number) => {
    let wins = 0;
    for (let i = 0; i < 600; i++) if (simulateMatch({ seed: `${level}:${i}`, home: me.team, away: botMatchTeam(level) }).winner === "home") wins++;
    return wins / 600;
  };
  const [low, mid, top] = [winRate(1), winRate(25), winRate(50)];
  assert.ok(low > mid + 0.15 && mid > top + 0.1, `${low} ${mid} ${top}`);
  assert.ok(low < 0.99);
});

test("live broadcast reveals events in order and ends on the real score", () => {
  const me = buildUserTeam("Me", "4-3-3", squad());
  assert.ok(me.ok);
  for (let seed = 0; seed < 200; seed++) {
    const bot = botMatchTeam(1);
    const result = simulateMatch({ seed, home: me.team, away: bot });
    const lines = commentary(result.events, new Map([...me.team.starters, ...me.team.bench, ...bot.starters].map((p) => [p.id, p.name])));
    const total = totalTicks(lines);
    let seen = 0;
    for (let tick = 0; tick <= total; tick++) {
      const now = broadcastAt(lines, tick);
      assert.deepEqual(now.shown, lines.slice(0, now.shown.length), "events appear in match order");
      assert.ok(now.shown.length >= seen);
      seen = now.shown.length;
      assert.equal(now.finished, tick === total);
    }
    const end = broadcastAt(lines, total);
    assert.equal(end.shown.length, lines.length);
    assert.deepEqual(end.score, result.score);
    assert.match(end.clock, /^90\+\d+'$/);
    assert.equal(broadcastAt(lines, 0).clock, "0'");
  }
});
