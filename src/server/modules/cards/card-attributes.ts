import data from "./card-attributes.json" with { type: "json" };
import { grow, totalOf } from "./growth.ts";
import { toCardViewData as present, type CardLike } from "../../../components/cards/card-adapter.ts";

const index: Readonly<Record<string, string>> = data;
type Edition = { id: string; positions: readonly string[]; ovr: number; baseOvr?: number };

// Approved QuickBall editions. The 99s retain their historical IDs.
// Their ordinary 88 editions have separate _v2 keys in the import.
const custom = new Map<string, number[]>([
  ["icon_paul_pogba_89_false", [76,84,91,87,70,88]],
  ["icon_sergen_yalcin_86_false", [78,89,93,92,43,67]],
  ["icon_hernan_crespo_88_false", [97,99,92,96,67,99]],
  ["icon_michael_owen_88_false", [99,99,94,99,66,93]],
]);

const estimates = new Map<string, number[]>([
  ["silver_lucas_monzon_68_false", [61,38,47,57,67,73]],
]);

export function cardPower(card: Edition) {
  const original = card.baseOvr ?? card.ovr;
  const pos = card.positions[0]?.replace(/\++$/, "") ?? "";
  const source = index[card.id];
  const raw = typeof source === "string" ? source.match(/\d\d/g)?.map(Number) ?? [] : [];
  // Only K-prefixed editions expose keeper fields. Every other GK keeps
  // the imported PAC/SHO/PAS/DRI/DEF/PHY values exactly like the card.
  const keeper = source?.[0] === "K";
  const approved = custom.get(card.id);
  const estimated = !approved && raw.length !== 6;
  const base = approved ?? (estimated ? estimates.get(card.id) : raw);
  if (!base) throw new Error("Missing six attributes for " + card.id);
  const values = grow(base, pos, original, card.ovr - original, keeper);
  const attributes = (keeper ? "K" : "") + values.map(n => String(n).padStart(2, "0")).join("");
  return { attributes, power: totalOf(values), estimated, values };
}

export function toCardViewData(card: CardLike) {
  const { power, estimated, attributes } = cardPower(card);
  return { ...present(card), power, estimated, attributes };
}
