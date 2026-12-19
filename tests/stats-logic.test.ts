import { test } from "node:test";
import assert from "node:assert/strict";
import { computeSideStats } from "../src/server/modules/matches/stats-logic.ts";

type Team = Parameters<typeof computeSideStats>[0];
type Ev = Parameters<typeof computeSideStats>[2][number];

const starters = Array.from({ length: 11 }, (_, i) => ({ id: `u${i}`, name: `P${i}`, position: (i === 0 ? "GK" : "CM") as "GK" | "CM", rating: 70 }));
const team: Team = { name: "T", starters, bench: [{ id: "u11", name: "Sub", position: "ST", rating: 70 }, { id: "u12", name: "Unused", position: "ST", rating: 70 }] };
const cardIdOf: Record<string, string> = Object.fromEntries([...starters.map((p) => p.id), "u11", "u12"].map((id) => [id, `card-${id}`]));
const ev = (e: Partial<Ev> & { type: Ev["type"] }): Ev => ({ minute: 10, extra: 0, ...e });

test("starters and substitutes who came on get an appearance; unused substitutes do not", () => {
  const events = [ev({ type: "substitution", team: "home", playerId: "u11", outId: "u3" })];
  const d = computeSideStats(team, cardIdOf, events, "home");
  assert.equal(d.length, 12);
  assert.ok(d.every((x) => x.matches === 1));
  assert.ok(!d.some((x) => x.cardId === "card-u12"));
});

test("goals, assists and cards go to the right card", () => {
  const events = [
    ev({ type: "goal", team: "home", playerId: "u9", assistId: "u8" }),
    ev({ type: "goal", team: "home", playerId: "u9" }),
    ev({ type: "yellow_card", team: "home", playerId: "u4" }),
    ev({ type: "red_card", team: "home", playerId: "u5" }),
  ];
  const by = Object.fromEntries(computeSideStats(team, cardIdOf, events, "home").map((x) => [x.cardId, x]));
  assert.equal(by["card-u9"].goals, 2);
  assert.equal(by["card-u8"].assists, 1);
  assert.equal(by["card-u4"].yellowCards, 1);
  assert.equal(by["card-u5"].redCards, 1);
});

test("events of the other side do not count, and unknown (bot) players are skipped", () => {
  const events = [ev({ type: "goal", team: "away", playerId: "u9" }), ev({ type: "goal", team: "home", playerId: "bot-9" })];
  const d = computeSideStats(team, cardIdOf, events, "home");
  assert.equal(d.find((x) => x.cardId === "card-u9")?.goals, 0);
  assert.ok(d.every((x) => x.goals === 0));
  assert.deepEqual(computeSideStats(team, {}, events, "home"), []);
});
