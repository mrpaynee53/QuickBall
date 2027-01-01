import { test } from "node:test";
import assert from "node:assert/strict";
import { cardPower, toCardViewData } from "../src/server/modules/cards/card-attributes.ts";
import { readFileSync } from "node:fs";
import { parseCardsCsv, POOL_BY_CATEGORY } from "../src/server/modules/cards/cards-csv.ts";
import art from "../src/components/cards/portraits86.json" with { type: "json" };

test("approved editions use the same six values for details and matches", () => {
  for (const [id, ovr, pos, fields, total] of [
    ["icon_hernan_crespo_88_false",99,"ST","979992966799",550],
    ["icon_michael_owen_88_false",99,"ST","999994996693",550],
    ["icon_paul_pogba_89_false",89,"CM","768491877088",496],
    ["icon_sergen_yalcin_86_false",86,"CAM","788993924367",462],
  ] as const) {
    const card = { id, ovr, positions:[pos], playerName:id, isHolo:false, category: id === "icon_sergen_yalcin_86_false" ? "HERO" as const : "ICON" as const };
    const view = toCardViewData(card);
    assert.equal(view.attributes, fields);
    assert.equal(view.estimated, false);
    assert.equal(view.power, total);
    assert.equal(cardPower(card).power, total);
    if (ovr === 99) {
      const normal = cardPower({...card, id:id+"_v2",ovr:88});
      assert.equal(normal.attributes,id.includes("crespo") ? "888770864271" : "908767864071");
    } else {
      const upgraded = toCardViewData({...card,baseOvr:ovr,ovr:ovr+3});
      assert.ok(upgraded.power > total);
      assert.equal(upgraded.attributes,cardPower({...card,baseOvr:ovr,ovr:ovr+3}).attributes);
    }
  }
  assert.equal(cardPower({id:"silver_lucas_monzon_68_false",positions:["CB"],ovr:68}).estimated,true);
});

test("Sungur and Sow retain separate identities by edition and share the correct player name", () => {
  const header = "player_name,norm_name,card_category,is_holo,ovr,positions_raw,country,club,league,source,pool,card_key";
  const result = parseCardsCsv(header + "\n" + readFileSync("data/quickball-extra-rows.csv", "utf8"));
  assert.deepEqual(result.report.errors, []);
  for (const [id, original, club, category, ovr, power] of [
    ["gold_cenk_sungur_83_false", "hero_cenk_sungur_87_false", "Fenerbahçe", "GOLD", 83, 445],
    ["hero_kalcha_sow_87_false", "gold_kalcha_sow_78_false", "Beşiktaş", "HERO", 87, 471],
  ] as const) {
    const card = result.cards.find(row => row.id === id);
    const previous = result.cards.find(row => row.id === original);
    assert.ok(card && previous);
    assert.equal(card.normName, previous.normName);
    assert.deepEqual(card.positions, previous.positions);
    assert.equal(card.club, club);
    assert.equal(previous.club, club);
    assert.equal(card.category, category);
    assert.equal(card.ovr, ovr);
    assert.equal(POOL_BY_CATEGORY[card.category], category === "GOLD" ? "STANDARD" : "SPECIAL");
    assert.equal(toCardViewData(card).power, power);
    assert.equal(toCardViewData(card).estimated, false);
    assert.ok(art[id]);
  }
});
