import { MATCH_CONFIG } from "./config.ts";
import type { Line, MatchPlayer, Position, TeamStrength } from "./types.ts";

const LINE_OF: Record<Position, Line> = {
  GK: "GK",
  CB: "DEF", LB: "DEF", RB: "DEF", LWB: "DEF", RWB: "DEF",
  CDM: "MID", CM: "MID", CAM: "MID", LM: "MID", RM: "MID",
  LW: "ATT", RW: "ATT", CF: "ATT", ST: "ATT",
};

export function lineOf(position: Position): Line {
  return LINE_OF[position];
}

function average(values: readonly number[], fallback: number): number {
  return values.length === 0 ? fallback : values.reduce((a, b) => a + b, 0) / values.length;
}

/** Functional ratings of the players CURRENTLY on the pitch (bench players are never passed in). */
export function computeStrength(onPitch: readonly MatchPlayer[]): TeamStrength {
  const overall = average(onPitch.map((p) => p.rating), 0);
  const avg = (line: Line): number => average(onPitch.filter((p) => lineOf(p.position) === line).map((p) => p.rating), overall);
  const att = avg("ATT");
  const mid = avg("MID");
  const def = avg("DEF");
  const w = MATCH_CONFIG.weights;
  return {
    attack: att * w.attack.ATT + mid * w.attack.MID,
    midfield: mid * w.midfield.MID + att * w.midfield.ATT + def * w.midfield.DEF,
    defense: def * w.defense.DEF + mid * w.defense.MID,
    goalkeeper: average(onPitch.filter((p) => lineOf(p.position) === "GK").map((p) => p.rating), overall),
    overall,
  };
}
