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

test("fullbacks, keepers and selected wingers have consistent match and display stats", () => {
  const { ok, cards } = parseCardsCsv(readRoster());
  assert.ok(ok);
  const byId = new Map(cards.map(c => [c.id, c]));
  assert.deepEqual(byId.get("icon_arda_turan_86_false")?.positions, ["LM", "LW", "CAM"]);
  for (const [id, position, power] of [
    ["icon_dani_alves_93_false", "RB", 522],
    ["icon_giuseppe_bergomi_91_false", "RB", 487],
    ["icon_gary_neville_89_false", "RB", 470],
    ["icon_willy_sagnol_88_false", "RB", 474],
    ["icon_gokhan_gonul_86_false", "RB", 469],
    ["icon_andreas_brehme_91_false", "LB", 516],
    ["icon_jordi_alba_90_false", "LB", 499],
    ["icon_patrice_evra_90_false", "LB", 494],
    ["icon_eric_abidal_88_false", "LB", 464],
    ["icon_hakan_unsal_85_false", "LB", 466],
    ["icon_lev_yashin_94_false", "GK", 282],
    ["icon_dida_91_false", "GK", 264],
    ["icon_claudio_taffarel_90_false", "GK", 261],
    ["icon_victor_valdes_89_false", "GK", 260],
    ["icon_volkan_demirel_86_false", "GK", 250],
    ["icon_fernando_muslera_89_false", "GK", 260],
    ["icon_angel_di_maria_91_false", "RW", 485],
    ["icon_nani_89_false", "RW", 468],
    ["icon_ryan_giggs_92_false", "LW", 486],
    ["icon_alexis_sanchez_90_false", "LW", 483],
    ["icon_tuncay_sanli_87_false", "LW", 465],
    ["icon_hasan_sas_86_false", "LW", 459],
  ] as const) {
    const card = byId.get(id);
    assert.ok(card, id);
    assert.equal(card.category, "ICON");
    assert.equal(card.positions[0], position);
    const stats = cardPower(card);
    assert.equal(stats.estimated, false);
    assert.equal(stats.values.length, 6);
    assert.equal(stats.power, power);
    for (const level of [0, 1, 2, 3]) {
      const copy: (typeof cards)[number] = upgraded(card, level);
      const view = toCardViewData(copy);
      assert.equal(view.attributes, cardPower(copy).attributes);
      assert.equal(view.power, power + Math.round(power * 12 * level / 1000));
    }
  }
});
