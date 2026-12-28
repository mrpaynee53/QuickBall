import { test } from "node:test";
import assert from "node:assert/strict";
import { readRoster } from "../scripts/read-roster.ts";
import { readFileSync } from "node:fs";
import portraits from "../src/components/cards/portraits86.json" with { type: "json" };
import { parseCardsCsv } from "../src/server/modules/cards/cards-csv.ts";
import { cardPower, toCardViewData } from "../src/server/modules/cards/card-attributes.ts";
import { upgraded } from "../src/server/modules/upgrades/upgrade-logic.ts";

test("new Icons have unique editions, portraits and consistent owned-copy power", () => {
  const { ok, cards } = parseCardsCsv(readRoster());
  assert.ok(ok);
  const art: Record<string,string> = portraits;
  for (const [name, pos, ovr, total] of [
    ["neymar","LW",91,485], ["ricardo quaresma","RW",87,455], ["luis suarez","ST",92,490],
    ["arjen robben","RW",91,480], ["david villa","ST",90,475], ["mesut ozil","CAM",90,470],
    ["edinson cavani","ST",88,468],
    ["adriano","ST",88,470], ["alex de souza","CAM",88,465], ["juninho pernambucano","CM",88,465],
    ["rustu recber","GK",87,255], ["arda turan","LM",86,455],
  ] as const) {
    const icons = cards.filter(c => c.normName === name && c.category === "ICON");
    assert.equal(icons.length,1,name);
    const [card] = icons;
    assert.equal(card.positions[0],pos);
    assert.equal(card.ovr,ovr);
    assert.equal(readFileSync(new URL("../public"+art[card.id],import.meta.url)).toString("ascii",8,12),"WEBP");
    for (const n of [0,1,2,3]) {
      const copy = upgraded(card,n);
      const stats = cardPower(copy);
      assert.equal(stats.estimated,false);
      assert.equal(stats.power,total+Math.round(total*12*n/1000));
      assert.equal(toCardViewData(copy).attributes,stats.attributes);
    }
  }
});
