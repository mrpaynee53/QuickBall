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
    ["neymar","LW",91,485], ["luis suarez","ST",93,496],
    ["robert lewandowski","ST",92,490],
    ["arjen robben","RW",91,480], ["david villa","ST",90,475], ["mesut ozil","CAM",90,470],
    ["edinson cavani","ST",88,468],
    ["adriano","ST",88,470], ["alex de souza","CAM",88,465], ["juninho pernambucano","CM",88,465],
    ["rustu recber","GK",87,255], ["arda turan","LM",89,471],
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

test("custom Icon editions have consistent match and display stats", () => {
  const { ok, cards } = parseCardsCsv(readRoster());
  assert.ok(ok);
  const byId = new Map(cards.map(c => [c.id, c]));
  assert.deepEqual(byId.get("icon_arda_turan_86_false")?.positions, ["LM", "LW", "CAM"]);
  for (const [id, positions] of [
    ["icon_angel_di_maria_91_false", "RW RM CAM"],
    ["icon_nani_89_false", "RW RM LW"],
    ["icon_ryan_giggs_92_false", "LW LM"],
    ["icon_hasan_sas_86_false", "LW LM RW"],
    ["icon_tuncay_sanli_87_false", "LW LM ST"],
    ["icon_alexis_sanchez_90_false", "LW ST"],
  ] as const) {
    assert.deepEqual(byId.get(id)?.positions, positions.split(" "), id);
  }
  for (const [id, position, power] of [
    ["icon_sergio_ramos_91_false", "CB", 502],
    ["icon_john_terry_90_false", "CB", 450],
    ["icon_fabio_cannavaro_89_false", "CB", 440],
    ["icon_pepe_89_false", "CB", 459],
    ["icon_diego_godin_88_false", "CB", 446],
    ["icon_diego_lugano_87_false", "CB", 438],
    ["icon_bulent_korkmaz_87_false", "CB", 437],
    ["icon_sergio_busquets_90_false", "CDM", 483],
    ["icon_edgar_davids_90_false", "CDM", 503],
    ["icon_gennaro_gattuso_88_false", "CDM", 462],
    ["icon_felipe_melo_86_false", "CDM", 467],
    ["icon_clarence_seedorf_90_false", "CM", 507],
    ["icon_michael_ballack_89_false", "CM", 503],
    ["icon_deco_89_false", "CM", 476],
    ["icon_tugay_kerimoglu_87_false", "CM", 478],
    ["icon_emre_belozoglu_87_false", "CM", 479],
    ["icon_hamit_altintop_86_false", "CM", 481],
    ["icon_yildiray_basturk_87_false", "CAM", 460],
    ["icon_matias_delgado_85_false", "CAM", 445],
    ["icon_romario_92_false", "ST", 474],
    ["icon_gabriel_batistuta_90_false", "ST", 474],
    ["icon_george_weah_90_false", "ST", 480],
    ["icon_nicolas_anelka_88_false", "ST", 461],
    ["icon_mario_jardel_88_false", "ST", 456],
    ["icon_metin_oktay_90_false", "ST", 471],
    ["icon_lefter_kucukandonyadis_89_false", "ST", 469],
    ["icon_tanju_colak_89_false", "ST", 462],
    ["icon_nihat_kahveci_88_false", "ST", 470],
    ["icon_burak_yilmaz_88_false", "ST", 466],
    ["icon_dani_alves_93_false", "RB", 484],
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
    ["icon_victor_valdes_89_false", "GK", 257],
    ["icon_volkan_demirel_86_false", "GK", 250],
    ["icon_fernando_muslera_89_false", "GK", 254],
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

test("Icon ratings retain their edition keys and Dani Alves stays below Cafu", () => {
  const { cards } = parseCardsCsv(readRoster());
  const byId = new Map(cards.map(card => [card.id, card]));
  for (const [id, rating] of [
    ["icon_dani_alves_93_false", 90],
    ["icon_fernando_muslera_89_false", 87],
    ["icon_victor_valdes_89_false", 88],
    ["icon_arda_turan_86_false", 89],
    ["icon_nihat_kahveci_88_false", 89],
    ["icon_sergio_ramos_91_false", 92],
    ["icon_pepe_89_false", 90],
    ["icon_fabio_cannavaro_89_false", 90],
  ] as const) {
    assert.equal(byId.get(id)?.ovr, rating, id);
  }
  const alves = byId.get("icon_dani_alves_93_false")!;
  const cafu = byId.get("icon_cafu_91_false")!;
  for (const level of [0, 1, 2, 3]) {
    assert.ok(cardPower(upgraded(alves, level)).power < cardPower(upgraded(cafu, level)).power);
  }
});

test("99 Icons match the existing 550 power tier with dedicated art", () => {
  const { cards } = parseCardsCsv(readRoster());
  const art: Record<string, string> = portraits;
  for (const [name, pos] of [["lionel messi", "RW CAM ST RM"], ["cristiano ronaldo", "ST LW RW"]]) {
    const icons = cards.filter(c => c.normName === name && c.category === "ICON");
    assert.equal(icons.length, 1);
    const [card] = icons;
    assert.equal(card.ovr, 99);
    assert.deepEqual(card.positions, pos.split(" "));
    assert.equal(cardPower(card).power, 550);
    assert.equal(cardPower(card).estimated, false);
    assert.equal(readFileSync(new URL("../public" + art[card.id], import.meta.url)).toString("ascii", 8, 12), "WEBP");
  }
});

test("Hero conversions keep edition IDs, positions, artwork and power", () => {
  const { cards } = parseCardsCsv(readRoster());
  const art: Record<string, string> = portraits;
  for (const [id, ovr, positions, power] of [
    ["icon_ricardo_quaresma_87_false", 88, "RW RM LW", 460],
    ["icon_sergen_yalcin_86_false", 86, "CAM CM ST", 462],
  ] as const) {
    const card = cards.find(c => c.id === id);
    assert.ok(card);
    assert.equal(card.category, "HERO");
    assert.equal(card.ovr, ovr);
    assert.deepEqual(card.positions, positions.split(" "));
    assert.equal(readFileSync(new URL("../public" + art[id], import.meta.url)).toString("ascii", 8, 12), "WEBP");
    for (const n of [0, 1, 2, 3]) {
      const view = toCardViewData(upgraded(card, n));
      assert.equal(view.card_category, "HERO");
      assert.equal(view.power, power + Math.round(power * 12 * n / 1000));
      assert.equal(view.estimated, false);
    }
  }
});
