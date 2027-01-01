import { PRESTIGE_ROSTERS } from "../src/server/modules/matches/prestige-rosters.ts";
import { levelLabel } from "../src/server/modules/matches/prestige.ts";
import { test } from "node:test";
import { bestFormation } from "../src/server/modules/matches/bot-lineup.ts";
import assert from "node:assert/strict";
import { BOT_TEAMS } from "../src/server/modules/matches/bot-teams.ts";
import {
  CAMPAIGN_RETRY_COOLDOWN_MS, botBenchBonus, botMatchTeam, getBotBench, isLevelUnlocked, levelCardRewardOvr, levelCoinReward,
  campaignProgress, getBotTeam, parseLevel, retryStatus, teamAverage, teamPower,
} from "../src/server/modules/matches/campaign-logic.ts";
import { buildUserTeam, type SquadCopy } from "../src/server/modules/matches/user-team.ts";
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
  for (const bad of [0, 101, 1.5, "1", null]) assert.equal(parseLevel(bad), null);
  assert.equal(parseLevel(50), 50);
  assert.ok(isLevelUnlocked(1, 0));
  assert.ok(isLevelUnlocked(3, 2));
  assert.ok(!isLevelUnlocked(4, 2));
  const last = new Date("2026-12-21T10:00:00Z");
  assert.deepEqual(retryStatus(null, last), { ready: true });
  assert.deepEqual(retryStatus(last, new Date(last.getTime() + CAMPAIGN_RETRY_COOLDOWN_MS - 1)), { ready: false, remainingMs: 1 });
  assert.deepEqual(retryStatus(last, new Date(last.getTime() + CAMPAIGN_RETRY_COOLDOWN_MS)), { ready: true });
});

const ids = ["james_trafford","carlos_romero","jeremy_jacquet","natan","jeremie_frimpong",
  "johan_manzambi","andrey_santos","mateus_fernandes","antonio_nusa","eli_junior_kroupi","savio","samu"];
const copy = (i: number, position: string, ovr = 80): SquadCopy => ({
  userCardId: `uc${i}`,
  card: { id: `gold_${ids[i]}_80_false`, playerName: `P${i}`, category: "GOLD", isHolo: false, ovr, positions: [position], country: "Türkiye", club: "Galatasaray", league: null },
});
const P433 = ["GK", "LB", "CB", "CB", "RB", "CM", "CM", "CM", "LW", "ST", "RW"];
const squad = (): SquadCopy[] => [...P433.map((p, i) => copy(i, p)), copy(11, "ST"), null, null, null, null];

test("user team: chemistry is added to ratings, bench included", () => {
  const r = buildUserTeam("Me", "4-3-3", squad());
  assert.ok(r.ok);
  assert.equal(r.chemistry, 100);
  assert.equal(r.team.starters.length, 11);
  assert.equal(r.team.bench.length, 1);
  assert.ok(Math.abs(r.team.starters[0].rating - (445 * 11 + 403 * .2) * 1.1 / 60) < 1e-8);
});

test("user team: an empty starter slot is refused", () => {
  const slots = squad();
  slots[9] = null;
  assert.equal(buildUserTeam("Me", "4-3-3", slots).ok, false);
});

test("bot teams get full chemistry and can be played", () => {
  assert.ok(botBenchBonus(1) > 0);
  for (const team of BOT_TEAMS) {
    const bench = getBotBench(team.level);
    assert.equal(bench.length, 5, team.name);
    assert.equal(new Set([...team.players, ...bench].map((p) => p[3])).size, 16, `${team.name}: same card twice`);
    assert.equal(botMatchTeam(team.level).bench.length, 5);

  }
  const me = buildUserTeam("Me", "4-3-3", squad());
  assert.ok(me.ok);
  for (let level = 1; level <= 50; level++) {
    const result = simulateMatch({ seed: level, home: me.team, away: botMatchTeam(level) });
    assert.ok(result.events.length > 0);
  }
});

test("campaign difficulty rises by stage with actual team identities preserved", () => {
  const averages = [0,10,20,30,40].map(i => BOT_TEAMS.slice(i,i+10).reduce((n,t) => n+teamPower(t),0)/10);
  for (let i=1;i<5;i++) assert.ok(averages[i] > averages[i-1]);
  assert.ok(teamPower(BOT_TEAMS[49]) > averages[4]);
});

test("higher levels are clearly harder, and the weakest level is not a sure win", () => {
  const slots = squad();
  getBotBench(25).forEach(([pos,name,ovr,id],i) => {
    slots[11+i] = {userCardId: "sub"+i,card:{id,playerName:name,category:"GOLD",isHolo:false,ovr,positions:[pos]}};
  });
  const me = buildUserTeam("Me", "4-3-3", slots);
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

test("shown team power equals match kickoff strength, and every bot player points to a card", () => {
  for (const team of BOT_TEAMS) {
    assert.equal(teamPower(team), Math.round(botMatchTeam(team.level).starters.reduce((n,p)=>n+p.rating,0) / 11 * 10) / 10);
    assert.ok(team.players.every((p) => typeof p[3] === "string" && p[3].length > 0));
  }
});

test("every bot team gets a formation that keeps all eleven, goalkeeper first", () => {
  const used = new Set<string>();
  for (const team of BOT_TEAMS) {
    const { formation, order } = bestFormation(team.players.map((p) => [p[0]]));
    used.add(formation.id);
    assert.equal(order[0], 0);
    assert.deepEqual([...order].sort((a, b) => a - b), [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
  }
  assert.ok(used.size > 1);
  console.log("formations used:", [...used].join(", "));
});

test("prestige requires all 50 wins and progresses one level at a time", () => {
  const first = BOT_TEAMS.map(({level}) => ({level}));
  assert.equal(campaignProgress(first.slice(1)), 0);
  assert.equal(campaignProgress(first.filter(c => c.level !== 32)), 31);
  assert.equal(isLevelUnlocked(51, 49), false);
  assert.equal(isLevelUnlocked(51, campaignProgress(first)), true);
  assert.equal(isLevelUnlocked(52, 50), false);
  assert.equal(isLevelUnlocked(101, 100), false);
  assert.equal(levelLabel(51), "Prestij 1 · Level 1");
  assert.equal(levelLabel(100), "Prestij 1 · Level 50");
  assert.deepEqual([60,70,80,90,100].map(levelCardRewardOvr), [84,86,88,90,92]);
});

test("prestige starts at 100, increases every match and boosts all 16 cards", () => {
  assert.equal(new Set(PRESTIGE_ROSTERS.map(t => t.name)).size, 50);
  assert.equal(getBotTeam(100).players[0][3], "icon_lev_yashin_94_false");
  for (const team of BOT_TEAMS) {
    const level = team.level + 50;
    const next = getBotTeam(level);
    const base = PRESTIGE_ROSTERS[team.level - 1].squad;
    assert.equal(new Set(base.map(p => p[3])).size, 16);
    assert.equal(new Set(base.map(p => p[1])).size, 16);
    assert.deepEqual(next.players.map(p => lineOf(p[0])),
      ["GK","DEF","DEF","DEF","DEF","MID","MID","MID","MID","ATT","ATT"]);
    if (level === 51) assert.equal(teamPower(next), 100);
    else assert.ok(teamPower(next) > teamPower(getBotTeam(level-1)), next.name);
    assert.deepEqual([...next.players, ...getBotBench(level)],
      base.map(([p,n,o,id]) => [p,n,Math.min(99,o+3),id]));
    assert.ok(teamPower(next) > teamPower(team));
    if (level === 100) assert.equal(teamPower(next), 114.3);
    const opponent = botMatchTeam(level);
    assert.ok([...opponent.starters, ...opponent.bench].every(p => p.rating >= 1 && p.rating <= 131));
    const actual = opponent.starters.reduce((n,p) => n+p.rating,0)/11;
    assert.equal(teamPower(next), Math.round(actual*10)/10);
  }
});

test("prestige first-win coins rise evenly between milestones", () => {
  const milestones = [[1, 85_000], [10, 105_000], [20, 130_000], [30, 155_000], [40, 180_000], [50, 210_000]];
  assert.equal(levelCoinReward(51), 85_000);
  for (let i = 1; i < milestones.length; i++) {
    const [start, from] = milestones[i - 1];
    const [end, to] = milestones[i];
    for (let stage = start + 1; stage <= end; stage++) {
      const amount = from + (to - from) * (stage - start) / (end - start);
      assert.equal(levelCoinReward(50 + stage), Math.round(amount / 100) * 100);
    }
  }
});
