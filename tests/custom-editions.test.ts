import { test } from "node:test";
import assert from "node:assert/strict";
import { cardPower, toCardViewData } from "../src/server/modules/cards/card-attributes.ts";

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
