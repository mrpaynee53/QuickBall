import promos from "./promo-attributes.json" with { type: "json" };
import data from "./card-attributes.json" with { type: "json" };
import { grow, totalOf } from "./growth.ts";
import { toCardViewData as present, type CardLike } from "../../../components/cards/card-adapter.ts";

const promoIndex: Readonly<Record<string, string>> = promos;
const index: Readonly<Record<string, string>> = data;
type Edition = { id: string; positions: readonly string[]; ovr: number; baseOvr?: number };

// Approved QuickBall editions. The 99s retain their historical IDs.
// Their ordinary 88 editions have separate _v2 keys in the import.
const custom = new Map<string, number[]>([
  ["gold_cenk_sungur_83_false", [78,82,87,86,43,69]],
  ["hero_kalcha_sow_87_false", [95,86,83,91,40,76]],
  ["gold_kalcha_sow_78_false", [89,74,73,82,38,68]],
  ["icon_sergio_ramos_91_false", [83,75,80,79,94,91]],
  ["icon_john_terry_90_false", [70,57,71,67,94,91]],
  ["icon_fabio_cannavaro_89_false", [81,45,59,77,93,85]],
  ["icon_pepe_89_false", [79,53,72,71,92,92]],
  ["icon_diego_godin_88_false", [72,54,72,70,91,87]],
  ["icon_diego_lugano_87_false", [71,56,67,66,88,90]],
  ["icon_bulent_korkmaz_87_false", [75,49,69,68,89,87]],
  ["icon_sergio_busquets_90_false", [68,64,90,86,91,84]],
  ["icon_edgar_davids_90_false", [86,74,82,86,87,88]],
  ["icon_gennaro_gattuso_88_false", [76,57,75,74,90,90]],
  ["icon_felipe_melo_86_false", [71,70,78,75,85,88]],
  ["icon_clarence_seedorf_90_false", [83,88,90,89,73,84]],
  ["icon_michael_ballack_89_false", [78,89,87,83,79,87]],
  ["icon_deco_89_false", [78,82,92,91,63,70]],
  ["icon_tugay_kerimoglu_87_false", [69,83,90,83,76,77]],
  ["icon_emre_belozoglu_87_false", [78,78,88,88,73,74]],
  ["icon_hamit_altintop_86_false", [78,85,83,80,74,81]],
  ["icon_yildiray_basturk_87_false", [83,80,87,90,48,72]],
  ["icon_matias_delgado_85_false", [78,82,86,88,43,68]],
  ["icon_romario_92_false", [94,95,80,95,34,76]],
  ["icon_gabriel_batistuta_90_false", [86,94,76,84,43,91]],
  ["icon_george_weah_90_false", [93,90,78,89,42,88]],
  ["icon_nicolas_anelka_88_false", [92,88,78,87,37,79]],
  ["icon_mario_jardel_88_false", [78,93,70,80,45,90]],
  ["icon_metin_oktay_90_false", [88,94,77,87,39,86]],
  ["icon_lefter_kucukandonyadis_89_false", [86,90,85,90,41,77]],
  ["icon_tanju_colak_89_false", [85,93,74,86,39,85]],
  ["icon_nihat_kahveci_88_false", [92,90,82,88,38,80]],
  ["icon_burak_yilmaz_88_false", [88,91,76,83,41,87]],
  ["icon_dani_alves_93_false", [90,69,85,86,80,74]],
  ["icon_giuseppe_bergomi_91_false", [87,60,78,78,94,90]],
  ["icon_gary_neville_89_false", [84,55,81,77,90,83]],
  ["icon_willy_sagnol_88_false", [85,61,86,79,85,78]],
  ["icon_gokhan_gonul_86_false", [87,64,80,81,81,76]],
  ["icon_andreas_brehme_91_false", [88,84,90,84,87,83]],
  ["icon_jordi_alba_90_false", [95,72,87,87,85,73]],
  ["icon_patrice_evra_90_false", [91,63,82,85,89,84]],
  ["icon_eric_abidal_88_false", [84,48,77,77,91,87]],
  ["icon_hakan_unsal_85_false", [85,67,79,76,81,78]],
  ["icon_angel_di_maria_91_false", [92,87,94,94,50,68]],
  ["icon_nani_89_false", [91,87,86,93,37,74]],
  ["icon_ryan_giggs_92_false", [94,85,93,94,48,72]],
  ["icon_alexis_sanchez_90_false", [91,90,84,92,46,80]],
  ["icon_tuncay_sanli_87_false", [86,85,79,85,48,82]],
  ["icon_hasan_sas_86_false", [87,80,83,89,43,77]],
  ["icon_neymar_91_false", [95,90,93,97,40,70]],
  ["icon_ricardo_quaresma_87_false", [89,84,90,95,34,68]],
  ["icon_luis_suarez_92_false", [87,95,84,91,45,88]],
  ["icon_lionel_messi_99_false", [97,99,99,99,69,87]],
  ["icon_cristiano_ronaldo_99_false", [99,99,93,98,62,99]],
  ["icon_robert_lewandowski_92_false", [86,96,81,90,46,91]],
  ["icon_arjen_robben_91_false", [95,91,87,95,37,75]],
  ["icon_david_villa_90_false", [89,93,83,90,42,78]],
  ["icon_mesut_ozil_90_false", [82,84,96,94,45,69]],
  ["icon_edinson_cavani_88_false", [83,92,76,84,45,88]],
  ["icon_adriano_88_false", [89,94,77,84,32,94]],
  ["icon_alex_de_souza_88_false", [76,89,93,91,43,73]],
  ["icon_juninho_pernambucano_88_false", [72,88,94,86,55,70]],
  ["icon_arda_turan_86_false", [83,82,90,94,49,73]],
  ["icon_paul_pogba_89_false", [76,84,91,87,70,88]],
  ["icon_sergen_yalcin_86_false", [78,89,93,92,43,67]],
  ["hero_cenk_sungur_87_false", [83,87,92,91,47,73]],
  ["icon_hernan_crespo_88_false", [97,99,92,96,67,99]],
  ["icon_michael_owen_88_false", [99,99,94,99,66,93]],
]);

const estimates = new Map<string, number[]>([
  ["silver_lucas_monzon_68_false", [61,38,47,57,67,73]],
]);

// Confirmed Icon editions in DIV/HAN/KIC/REF/SPD/POS order.
const iconKeeperStats = new Map<string, string>([
  ["icon_jerzy_dudek_86_false", "K878480916286"],
  ["icon_tim_howard_85_false", "K858287865484"],
  ["icon_gianluigi_buffon_92_false", "K958879945190"],
  ["icon_oliver_kahn_91_false", "K938670955789"],
  ["icon_casillas_90_false", "K908884935988"],
  ["icon_peter_schmeichel_89_false", "K898486914787"],
  ["icon_edwin_van_der_sar_88_false", "K848779863992"],
  ["icon_petr_cech_88_false", "K868576885490"],
]);

// QuickBall estimates in DIV/HAN/KIC/REF/SPD/POS order. Edition keys
// are stable even where the displayed OVR has changed.
const keeperEditions = new Map<string, number[]>([
  ["icon_lev_yashin_94_false", [96,94,85,97,65,95]],
  ["icon_dida_91_false", [93,89,85,95,59,90]],
  ["icon_claudio_taffarel_90_false", [91,90,84,93,57,91]],
  ["icon_victor_valdes_89_false", [88,86,90,90,59,87]],
  ["icon_rustu_recber_87_false", [89,84,81,91,62,86]],
  ["icon_fernando_muslera_89_false", [88,85,82,90,54,89]],
  ["icon_volkan_demirel_86_false", [87,85,81,89,54,86]],
]);

function keeperProfile(id: string, rating: number) {
  const edition = keeperEditions.get(id);
  if (edition) return edition;
  // Balanced, reflex and distributor profiles around the imported GK scale.
  // Choose deterministically without using any outfield stats.
  let seed = 0;
  for (const ch of id) seed = (31 * seed + ch.charCodeAt(0)) >>> 0;
  const offsets = [[0,-1,-5,2,0,0], [1,-2,-7,4,3,-1], [-1,-1,1,1,-2,0]][seed % 3];
  return offsets.map((offset, i) => {
    const baseline = i === 4 ? Math.round(rating * 0.61) : rating;
    return Math.min(99, Math.max(1, baseline + offset));
  });
}

export function cardPower(card: Edition) {
  const original = card.baseOvr ?? card.ovr;
  const source = iconKeeperStats.get(card.id) ?? index[card.id] ?? promoIndex[card.id];
  const raw = typeof source === "string" ? source.match(/\d\d/g)?.map(Number) ?? [] : [];
  const nativeKeeper = source?.[0] === "K" && raw.length === 6;
  const keeper = card.positions[0] === "GK";
  const approved = custom.get(card.id);
  const estimated = keeper ? !nativeKeeper : !approved && raw.length !== 6;
  const base = keeper
    ? (nativeKeeper ? raw : keeperProfile(card.id, original))
    : approved ?? (estimated ? estimates.get(card.id) : raw);
  if (!base) throw new Error("Missing six attributes for " + card.id);
  const values = grow(base, card.ovr - original);
  const attributes = (keeper ? "K" : "") + values.map(n => String(n).padStart(2, "0")).join("");
  return { attributes, power: totalOf(values), estimated, values };
}

export function toCardViewData(card: CardLike) {
  const { power, estimated, attributes } = cardPower(card);
  return { ...present(card), power, estimated, attributes };
}
