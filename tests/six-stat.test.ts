import { test } from "node:test";
import assert from "node:assert/strict";
import { squadPower } from "../src/lib/squad-power.ts";
import { cardPower } from "../src/server/modules/cards/card-attributes.ts";
import { grow, totalOf } from "../src/server/modules/cards/growth.ts";
import { upgraded } from "../src/server/modules/upgrades/upgrade-logic.ts";

test("20% per sub, only five, chemistry multiplies both, no intermediate rounding", () => {
  const s = Array(11).fill(450);
  const b = Array(5).fill(400);
  assert.equal(squadPower(s,[],0).power, 82.5);
  assert.ok(Math.abs(squadPower(s,[...b,500],100).power - (4950+400)*1.1/60) < 1e-9);
  const lineup = squadPower(s,b,67);
  assert.ok(Math.abs(lineup.power - lineup.matchValue(450)) < 1e-9);
});
test("bonus uses the original total, rounded once and capped at three levels", () => {
  const base = [95,90,93,97,40,70];
  assert.deepEqual([0,1,2,3,4].map(n => totalOf(grow(base,n))), [485,491,497,502,502]);
  assert.deepEqual(grow([90,90,90,30,30,30],3), [94,93,93,31,31,31]);
  assert.deepEqual(grow([99,99,99,99,99,50],1), [99,99,99,99,99,57]);
  assert.equal(totalOf(grow([99,99,99,99,99,98],3)),594);
});
test("owned copy upgrades stay isolated, each field capped and monotone", () => {
  const card = {id:"icon_pele_95_false",ovr:92,positions:["CAM"]};
  const before = cardPower(card);
  const after = cardPower(upgraded(card,3));
  assert.ok(after.power > before.power);
  assert.equal(cardPower(card).power,509);
  const start = [99,99,75,92,36,68];
  let prev = start;
  for (const n of [1,2,3]) {
    const next = grow(start,n);
    assert.ok(next.every((v,i)=>v<=99 && v>=prev[i]));
    assert.ok(totalOf(next)>totalOf(prev));
    prev = next;
  }
});

test("keep the original six on normal goalkeepers and separate GK fields on specials", () => {
  const buffon = {id:"icon_gianluigi_buffon_92_false",ovr:92,positions:["GK"]};
  const raw = cardPower(buffon);
  assert.deepEqual(raw.values,[51,25,32,55,18,59]);
  assert.equal(raw.power,240);
  assert.equal(raw.estimated,false);
  assert.equal(cardPower(upgraded(buffon,3)).power,249);
  assert.equal(cardPower({...buffon,id:"totw_gianluigi_donnarumma_90_false",ovr:90}).attributes[0],"K");
});
