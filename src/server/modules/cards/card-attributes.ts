import data from "./card-attributes.json" with { type: "json" };
import { grow, targetTotal, totalOf } from "./growth.ts";
import { toCardViewData as present, type CardLike } from "../../../components/cards/card-adapter.ts";

const index: Readonly<Record<string, string>> = data;
type Edition = { id: string; positions: readonly string[]; ovr: number; baseOvr?: number };

// Game estimates only, kept separate from imported data. Positional means
// within one OVR for missing rows. Two custom 99s use their own 88 profiles.
const missing = new Map<string, number[]>([
  ["icon_paul_pogba_89_false", [79,82,86,86,78,80]],
  ["icon_sergen_yalcin_86_false", [81,83,84,86,64,73]],
  ["silver_lucas_monzon_68_false", [61,38,47,57,67,73]],
  ["icon_hernan_crespo_88_false", [98,99,82,97,54,93]],
  ["icon_michael_owen_88_false", [99,99,81,98,53,93]],
]);

function estimateKeeper(ovr: number, raw: number[]) {
  // Relative shape from 33 GK editions with keeper fields. Retain the
  // available pace; split remaining power across five keeper skills.
  const speed = raw[0] ?? Math.round(ovr * .62);
  const rest = targetTotal(ovr) - speed;
  const mean = Math.floor(rest / 5);
  const a = [mean+1, mean-1, mean-3, mean+2, speed, mean+1];
  for (const i of [3,0,5,1,2,4]) {
    a[i] = Math.min(99, a[i] + Math.max(0, targetTotal(ovr) - totalOf(a)));
  }
  return a;
}

export function cardPower(card: Edition) {
  const original = card.baseOvr ?? card.ovr;
  const pos = card.positions[0]?.replace(/\++$/, "") ?? "";
  const source = index[card.id];
  const raw = typeof source === "string" ? source.match(/\d\d/g)?.map(Number) ?? [] : [];
  const keeper = pos === "GK" || source?.[0] === "K";
  const estimated = raw.length !== 6 || (keeper && source[0] !== "K");
  let base = raw;
  if (estimated) {
    if (keeper) base = estimateKeeper(original, raw);
    else {
      const t = targetTotal(original);
      base = missing.get(card.id) ?? Array.from({length:6}, (_, i) => Math.floor(t/6) + Number(i < t%6));
    }
  }
  const values = grow(base, pos, original, card.ovr - original);
  const attributes = (keeper ? "K" : "") + values.map(n => String(n).padStart(2, "0")).join("");
  return { attributes, power: totalOf(values), estimated, values };
}

export function toCardViewData(card: CardLike) {
  const { power, estimated, attributes } = cardPower(card);
  return { ...present(card), power, estimated, attributes };
}
