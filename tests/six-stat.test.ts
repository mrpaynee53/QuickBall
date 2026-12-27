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
test("95 target is the two natural editions' mean, not a fixed +101", () => {
  const power = (id: string) => cardPower({id,ovr:95,positions:["CAM"]}).power;
  const mean = (power("icon_pele_95_false") + power("icon_diego_armando_maradona_95_false")) / 2;
  assert.equal(mean,499);
  for (const start of [464,474,483,485,489,517]) {
    const base = [90,90,80,90,start-430,80];
    const end = totalOf(grow(base,"ST",92,3));
    assert.ok(end >= start+3);
    if (start < mean) assert.ok(Math.abs(end-mean) <= 9);
  }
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
    const next = grow(start,"ST",92,n);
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
  assert.equal(cardPower(upgraded(buffon,3)).power,256);
  assert.equal(cardPower({...buffon,id:"totw_gianluigi_donnarumma_90_false",ovr:90}).attributes[0],"K");
});
