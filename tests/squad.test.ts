import { test } from "node:test";
import assert from "node:assert/strict";
import { FORMATIONS, SLOT_COUNT, formationLayout, getFormation, type Position } from "../src/server/modules/squad/formations.ts";
import { closePositions, positionFit } from "../src/server/modules/squad/position-fit.ts";
import { emptySquad, isValidSquad, parseTeamAction, placeCard, removeCard, starterAverage, swapSlots } from "../src/server/modules/squad/squad-logic.ts";

const POS = new Set<Position>(["GK", "CB", "LB", "RB", "LWB", "RWB", "CDM", "CM", "CAM", "LM", "RM", "LW", "RW", "CF", "ST"]);

test("formations: unique ids, 11 players, goalkeeper first and only goalkeeper, valid positions", () => {
  assert.equal(new Set(FORMATIONS.map((f) => f.id)).size, FORMATIONS.length);
  for (const f of FORMATIONS) {
    const all = f.rows.flat();
    assert.equal(all.length, 11, f.id);
    assert.deepEqual(f.rows[0], ["GK"], f.id);
    assert.equal(all.filter((p) => p === "GK").length, 1, f.id);
    assert.ok(all.every((p) => POS.has(p)), f.id);
  }
});
test("formation name matches the lines: defenders, midfield total, attackers", () => {
  for (const f of FORMATIONS) {
    const digits = f.id.split(" ")[0].split("-").map(Number);
    const rows = f.rows.slice(1);
    const mid = digits.slice(1, -1).reduce((x, y) => x + y, 0);
    assert.equal(rows[0].length, digits[0], `${f.id} defenders`);
    assert.equal(rows.at(-1)!.length, digits.at(-1), `${f.id} attackers`);
    assert.equal(rows.slice(1, -1).flat().length, mid, `${f.id} midfield`);
  }
});
test("layout: 11 slots, indexes 0-10, inside the pitch, goalkeeper at the bottom centre, no overlaps", () => {
  for (const f of FORMATIONS) {
    const l = formationLayout(f);
    assert.equal(l.length, 11);
    assert.deepEqual(l.map((s) => s.index), [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
    assert.equal(l[0].position, "GK");
    assert.equal(l[0].x, 50);
    assert.ok(l.every((s) => s.x >= 0 && s.x <= 100 && s.y >= 0 && s.y <= 100), f.id);
    const keys = new Set(l.map((s) => `${s.x}/${s.y}`));
    assert.equal(keys.size, 11, `${f.id} has overlapping slots`);
    const gkY = l[0].y;
    assert.ok(l.slice(1).every((s) => s.y < gkY), f.id);
  }
});
test("layout: left and right wide players sit on the sides", () => {
  const l = formationLayout(getFormation("4-3-3")!);
  const lb = l.find((s) => s.position === "LB")!;
  const rb = l.find((s) => s.position === "RB")!;
  assert.ok(lb.x < 20 && rb.x > 80);
});
test("getFormation rejects unknown ids", () => {
  assert.equal(getFormation("9-9-9"), null);
  assert.equal(getFormation(undefined), null);
  assert.equal(getFormation("4-3-3")?.id, "4-3-3");
});

test("fit: own position is exact (green), also for secondary positions", () => {
  assert.equal(positionFit(["LW", "ST"], [], "LW"), "exact");
  assert.equal(positionFit(["LW", "ST"], [], "ST"), "close");
  assert.equal(positionFit(["LW", "ST"], ["ST"], "ST"), "exact");
});
test("fit: LW in an LM slot is close (yellow), as the owner described", () => {
  assert.equal(positionFit(["LW"], [], "LM"), "close");
});
test("fit: LW in a CB slot is wrong (red); outfield player in goal is wrong", () => {
  assert.equal(positionFit(["LW"], [], "CB"), "wrong");
  assert.equal(positionFit(["ST"], [], "GK"), "wrong");
  assert.equal(positionFit(["GK"], [], "ST"), "wrong");
});
test("fit: a learned position turns the frame green", () => {
  assert.equal(positionFit(["LW"], [], "LM"), "close");
  assert.equal(positionFit(["LW"], ["LM"], "LM"), "exact");
});
test("close pairs are symmetric and never involve the goalkeeper", () => {
  for (const a of POS) for (const b of closePositions(a)) assert.ok(closePositions(b).includes(a), `${a}-${b}`);
  assert.deepEqual(closePositions("GK"), []);
});

const E = (n: number, card = `c${n}`) => ({ userCardId: `u${n}`, cardId: card });

test("place: fills an empty slot", () => {
  const r = placeCard(emptySquad(), 3, E(1));
  assert.ok(r.ok);
  if (r.ok) assert.equal(r.state[3]?.userCardId, "u1");
});
test("place: the same CARD (another copy) cannot be in the squad twice", () => {
  const first = placeCard(emptySquad(), 0, E(1, "same"));
  assert.ok(first.ok);
  if (!first.ok) return;
  const second = placeCard(first.state, 5, E(2, "same"));
  assert.equal(second.ok, false);
  if (!second.ok) assert.equal(second.status, 409);
});
test("place: a copy already in the squad moves and swaps with the target player", () => {
  let s = emptySquad();
  for (const [slot, n] of [[1, 1], [2, 2]] as const) {
    const r = placeCard(s, slot, E(n));
    assert.ok(r.ok);
    if (r.ok) s = r.state;
  }
  const moved = placeCard(s, 2, E(1));
  assert.ok(moved.ok);
  if (moved.ok) {
    assert.equal(moved.state[2]?.userCardId, "u1");
    assert.equal(moved.state[1]?.userCardId, "u2");
    assert.ok(isValidSquad(moved.state));
  }
});
test("place: replacing a slot with another copy of the SAME card is allowed", () => {
  const a = placeCard(emptySquad(), 4, E(1, "x"));
  assert.ok(a.ok);
  if (!a.ok) return;
  const b = placeCard(a.state, 4, E(2, "x"));
  assert.ok(b.ok);
  if (b.ok) assert.equal(b.state[4]?.userCardId, "u2");
});
test("place/remove/swap: bad slot numbers are rejected", () => {
  for (const bad of [-1, 16, 1.5, NaN]) {
    assert.equal(placeCard(emptySquad(), bad, E(1)).ok, false);
    assert.equal(removeCard(emptySquad(), bad).ok, false);
    assert.equal(swapSlots(emptySquad(), 0, bad).ok, false);
  }
});
test("swap: starter and substitute change places, empty slots swap too", () => {
  const a = placeCard(emptySquad(), 2, E(1));
  assert.ok(a.ok);
  if (!a.ok) return;
  const r = swapSlots(a.state, 2, 12);
  assert.ok(r.ok);
  if (r.ok) {
    assert.equal(r.state[2], null);
    assert.equal(r.state[12]?.userCardId, "u1");
  }
});
test("remove empties the slot", () => {
  const a = placeCard(emptySquad(), 7, E(1));
  assert.ok(a.ok);
  if (!a.ok) return;
  const r = removeCard(a.state, 7);
  assert.ok(r.ok);
  if (r.ok) assert.equal(r.state[7], null);
});
test("isValidSquad: wrong length, duplicate copy and duplicate card are invalid", () => {
  assert.equal(isValidSquad([]), false);
  const s = emptySquad();
  s[0] = E(1, "a");
  s[1] = E(1, "b");
  assert.equal(isValidSquad(s), false);
  s[1] = E(2, "a");
  assert.equal(isValidSquad(s), false);
  s[1] = E(2, "b");
  assert.equal(isValidSquad(s), true);
  assert.equal(SLOT_COUNT, 16);
});
test("starterAverage rounds to one decimal and handles no players", () => {
  assert.equal(starterAverage([80, 81, 82]), 81);
  assert.equal(starterAverage([80, 81]), 80.5);
  assert.equal(starterAverage([]), null);
});
test("parseTeamAction: accepts the four actions, rejects junk", () => {
  assert.deepEqual(parseTeamAction({ action: "formation", formation: "4-4-2" }), { action: "formation", formation: "4-4-2" });
  assert.deepEqual(parseTeamAction({ action: "place", slotIndex: 3, userCardId: "abc" }), { action: "place", slotIndex: 3, userCardId: "abc" });
  assert.deepEqual(parseTeamAction({ action: "remove", slotIndex: 15 }), { action: "remove", slotIndex: 15 });
  assert.deepEqual(parseTeamAction({ action: "swap", a: 0, b: 11 }), { action: "swap", a: 0, b: 11 });
  for (const bad of [null, {}, { action: "x" }, { action: "place", slotIndex: 16, userCardId: "a" }, { action: "place", slotIndex: 1 }, { action: "swap", a: 1 }, { action: "formation", formation: 5 }]) {
    assert.equal(parseTeamAction(bad as never), null);
  }
});

import { parsePickerQuery, PICKER_PAGE_SIZE } from "../src/server/modules/squad/copies-query.ts";

test("picker query: defaults, search is normalised, position and page are validated", () => {
  assert.deepEqual(parsePickerQuery(new URLSearchParams("")), { q: "", position: null, page: 1 });
  assert.equal(parsePickerQuery(new URLSearchParams("q=Mbapp%C3%A9")).q, "mbappe");
  assert.equal(parsePickerQuery(new URLSearchParams("position=st")).position, "ST");
  assert.equal(parsePickerQuery(new URLSearchParams("position=XX")).position, null);
  for (const bad of ["0", "-3", "abc", "1.5", "99999"]) assert.equal(parsePickerQuery(new URLSearchParams(`page=${bad}`)).page, 1);
  assert.equal(parsePickerQuery(new URLSearchParams("page=7")).page, 7);
  assert.equal(parsePickerQuery(new URLSearchParams(`q=${"a".repeat(500)}`)).q.length, 40);
  assert.ok(PICKER_PAGE_SIZE > 0);
});
