// Formations and slot layout (GAME_DESIGN.md section 4). Pure data + pure functions, no imports.
// A formation is a list of rows from the goalkeeper to the strikers, each row left to right.
// Slot index 0 is always the goalkeeper; indexes 0-10 are the starters, 11-15 the five substitutes.
// NOTE: the formation names come from the EA FC formation list; the exact positions of each slot are
// written from football knowledge and should be checked against the game. Fix them here only.

export type Position = "GK" | "CB" | "LB" | "RB" | "LWB" | "RWB" | "CDM" | "CM" | "CAM" | "LM" | "RM" | "LW" | "RW" | "CF" | "ST";

export const STARTER_COUNT = 11;
export const BENCH_COUNT = 5;
export const SLOT_COUNT = STARTER_COUNT + BENCH_COUNT;
export const DEFAULT_FORMATION = "4-3-3";

const B4: Position[] = ["LB", "CB", "CB", "RB"];
const B3: Position[] = ["CB", "CB", "CB"];
const B5: Position[] = ["LWB", "CB", "CB", "CB", "RWB"];
const M4: Position[] = ["LM", "CM", "CM", "RM"];
const FRONT3: Position[] = ["LW", "ST", "RW"];

export type Formation = { id: string; rows: Position[][] };

const f = (id: string, ...rows: Position[][]): Formation => ({ id, rows: [["GK"], ...rows] });

export const FORMATIONS: readonly Formation[] = [
  f("3-1-4-2", B3, ["CDM"], M4, ["ST", "ST"]),
  f("3-4-1-2", B3, M4, ["CAM"], ["ST", "ST"]),
  f("3-4-2-1", B3, M4, ["CAM", "CAM"], ["ST"]),
  f("3-4-3", B3, M4, FRONT3),
  f("3-5-2", B3, ["LM", "CDM", "CDM", "RM"], ["CAM"], ["ST", "ST"]),
  f("4-1-2-1-2 Narrow", B4, ["CDM"], ["CM", "CM"], ["CAM"], ["ST", "ST"]),
  f("4-1-2-1-2 Wide", B4, ["CDM"], ["LM", "RM"], ["CAM"], ["ST", "ST"]),
  f("4-1-3-2", B4, ["CDM"], ["LM", "CM", "RM"], ["ST", "ST"]),
  f("4-1-4-1", B4, ["CDM"], M4, ["ST"]),
  f("4-2-1-3", B4, ["CDM", "CDM"], ["CAM"], FRONT3),
  f("4-2-2-2", B4, ["CDM", "CDM"], ["CAM", "CAM"], ["ST", "ST"]),
  f("4-2-3-1", B4, ["CDM", "CDM"], ["CAM", "CAM", "CAM"], ["ST"]),
  f("4-2-3-1 Wide", B4, ["CDM", "CDM"], ["LM", "CAM", "RM"], ["ST"]),
  f("4-2-4", B4, ["CM", "CM"], ["LW", "ST", "ST", "RW"]),
  f("4-3-1-2", B4, ["CM", "CM", "CM"], ["CAM"], ["ST", "ST"]),
  f("4-3-2-1", B4, ["CM", "CM", "CM"], ["CAM", "CAM"], ["ST"]),
  f("4-3-3", B4, ["CM", "CM", "CM"], FRONT3),
  f("4-3-3 Attack", B4, ["CM", "CM", "CAM"], FRONT3),
  f("4-3-3 Defend", B4, ["CDM", "CDM", "CM"], FRONT3),
  f("4-3-3 Holding", B4, ["CM", "CDM", "CM"], FRONT3),
  f("4-4-1-1", B4, M4, ["CF"], ["ST"]),
  f("4-4-2", B4, M4, ["ST", "ST"]),
  f("4-4-2 Holding", B4, ["LM", "CDM", "CDM", "RM"], ["ST", "ST"]),
  f("4-5-1 Attack", B4, ["LM", "CM", "CAM", "CM", "RM"], ["ST"]),
  f("4-5-1 Flat", B4, ["LM", "CM", "CM", "CM", "RM"], ["ST"]),
  f("5-2-1-2", B5, ["CM", "CM"], ["CAM"], ["ST", "ST"]),
  f("5-2-3", B5, ["CM", "CM"], FRONT3),
  f("5-3-2", B5, ["CM", "CM", "CM"], ["ST", "ST"]),
  f("5-4-1", B5, M4, ["ST"]),
];

export function getFormation(id: unknown): Formation | null {
  return typeof id === "string" ? (FORMATIONS.find((x) => x.id === id) ?? null) : null;
}

export type SlotLayout = { index: number; position: Position; /** percent, 0 = left */ x: number; /** percent, 0 = top (attack) */ y: number };

const WIDE_LEFT = new Set<Position>(["LB", "LWB", "LM", "LW"]);
const WIDE_RIGHT = new Set<Position>(["RB", "RWB", "RM", "RW"]);

/** Pitch coordinates of the 11 starter slots (in slot index order). */
export function formationLayout(formation: Formation): SlotLayout[] {
  const out: SlotLayout[] = [];
  const last = formation.rows.length - 1;
  let index = 0;
  formation.rows.forEach((row, r) => {
    const y = last === 0 ? 50 : 90 - (r * 80) / last; // goalkeeper row at the bottom
    const n = row.length;
    const leftWide = n >= 3 && WIDE_LEFT.has(row[0]);
    const rightWide = n >= 3 && WIDE_RIGHT.has(row[n - 1]);
    row.forEach((position, i) => {
      let x: number;
      if (n === 1) x = 50;
      else if (leftWide && i === 0) x = 12;
      else if (rightWide && i === n - 1) x = 88;
      else {
        // spread the remaining players evenly between the wide players (or the edges)
        const from = leftWide ? 1 : 0;
        const to = rightWide ? n - 2 : n - 1;
        const innerLo = leftWide ? 34 : 20;
        const innerHi = rightWide ? 66 : 80;
        x = from === to ? 50 : innerLo + ((i - from) * (innerHi - innerLo)) / (to - from);
      }
      out.push({ index: index++, position, x: Math.round(x * 10) / 10, y: Math.round(y * 10) / 10 });
    });
  });
  return out;
}
