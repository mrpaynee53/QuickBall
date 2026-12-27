// Match simulation: one tick per minute (stoppage time included). PURE and seeded.
//
// Each tick: who has the ball -> maybe a foul (and a card) -> maybe an offside -> maybe an attack.
// An attack: shot? -> post? -> on target? -> goal or save. Strength differences only move the
// probabilities, so a stronger team usually wins but is never guaranteed to (GAME_DESIGN.md section 7).
// Cards: after a foul a yellow or red card may follow; a red card (or a second yellow) sends the player off and
// the team plays on with one man less. Not built yet (agreed order): injuries, penalties.

import { MATCH_CONFIG as C } from "./config.ts";
import { createRng, type Rng } from "./rng.ts";
import { computeStrength, lineOf } from "./team-ratings.ts";
import type {
  Line, MatchEvent, MatchInput, MatchPlayer, MatchResult, MatchTeam, Side, TeamStats, TeamStrength,
} from "./types.ts";

const clamp = (v: number, min: number, max: number): number => Math.min(max, Math.max(min, v));
const other = (side: Side): Side => (side === "home" ? "away" : "home");

type TeamState = {
  name: string;
  onPitch: MatchPlayer[];
  bench: MatchPlayer[];
  subsUsed: number;
  plannedSubMinutes: number[];
  strength: TeamStrength;
  /** Players who came on as substitutes: they are not taken off again. */
  fresh: Set<string>;
  /** Players who already have one yellow card in this match. */
  yellowed: Set<string>;
  stats: Omit<TeamStats, "possession">;
};

function validateTeam(team: MatchTeam, label: string): void {
  if (team.starters.length !== 11) throw new RangeError(`${label}: exactly 11 starters are required`);
  if (team.bench.length > 5) throw new RangeError(`${label}: at most 5 substitutes are allowed`);
  if (team.starters.filter((p) => p.position === "GK").length !== 1) throw new RangeError(`${label}: exactly one goalkeeper is required`);
  const ids = new Set<string>();
  for (const p of [...team.starters, ...team.bench]) {
    if (!Number.isFinite(p.rating) || p.rating < 1 || p.rating > 131) throw new RangeError(`${label}: invalid rating for ${p.id}`);
    if (ids.has(p.id)) throw new RangeError(`${label}: duplicate player id ${p.id}`);
    ids.add(p.id);
  }
}

function initTeam(team: MatchTeam, rng: Rng): TeamState {
  const { max, earliest, latest } = C.substitutions;
  const minutes = new Set<number>();
  while (minutes.size < max) minutes.add(earliest + rng.int(latest - earliest + 1));
  return {
    name: team.name,
    onPitch: team.starters.map((p) => ({ ...p })),
    bench: team.bench.map((p) => ({ ...p })),
    subsUsed: 0,
    plannedSubMinutes: [...minutes].sort((a, b) => a - b),
    strength: computeStrength(team.starters),
    fresh: new Set(),
    yellowed: new Set(),
    stats: { goals: 0, shots: 0, shotsOnTarget: 0, saves: 0, posts: 0, corners: 0, fouls: 0, offsides: 0 },
  };
}

export function simulateMatch(input: MatchInput): MatchResult {
  validateTeam(input.home, "home");
  validateTeam(input.away, "away");

  const rng = createRng(input.seed);
  const teams: Record<Side, TeamState> = { home: initTeam(input.home, rng), away: initTeam(input.away, rng) };
  const kickoffStrength: Record<Side, TeamStrength> = { home: teams.home.strength, away: teams.away.strength };
  const events: MatchEvent[] = [];
  const score = { home: 0, away: 0 };
  const possessionTicks: Record<Side, number> = { home: 0, away: 0 };

  let minute = 0;
  let extra = 0;
  const emit = (e: Omit<MatchEvent, "minute" | "extra">): void => {
    events.push({ minute, extra, ...e });
  };

  const pick = (side: Side, lineWeight: Record<string, number>, exclude?: string): MatchPlayer => {
    const players = teams[side].onPitch.filter((p) => p.id !== exclude);
    const weights = players.map((p) => lineWeight[lineOf(p.position)] * Math.pow(p.rating / 75, 3));
    if (weights.every((w) => w === 0)) return players[rng.int(players.length)];
    return players[rng.weighted(weights)];
  };
  const keeperOf = (side: Side): MatchPlayer => teams[side].onPitch.find((p) => p.position === "GK") as MatchPlayer;

  function attack(att: Side): void {
    const def = other(att);
    const diff = teams[att].strength.attack - teams[def].strength.defense;
    if (!rng.chance(clamp(C.shot.base + C.shot.perRating * diff, C.shot.min, C.shot.max))) return;

    const shooter = pick(att, C.shooterLineWeight);
    const keeper = keeperOf(def);
    teams[att].stats.shots++;

    if (rng.chance(C.postChance)) {
      teams[att].stats.posts++;
      emit({ type: "post", team: att, playerId: shooter.id });
      return;
    }
    const onTarget = clamp(C.onTarget.base + C.onTarget.perRating * (shooter.rating - 75), C.onTarget.min, C.onTarget.max);
    if (!rng.chance(onTarget)) {
      emit({ type: "miss", team: att, playerId: shooter.id });
      if (rng.chance(C.cornerAfterMiss)) {
        teams[att].stats.corners++;
        emit({ type: "corner", team: att });
      }
      return;
    }
    teams[att].stats.shotsOnTarget++;
    // The back line contests the shot with the keeper. Keep the six fields unchanged.
    const resistance = 0.25 * keeper.rating + 0.75 * teams[def].strength.defense;
    const pGoal = clamp(C.goal.base + C.goal.perRating * (shooter.rating - resistance), C.goal.min, C.goal.max);
    if (rng.chance(pGoal)) {
      teams[att].stats.goals++;
      score[att]++;
      const assister = rng.chance(C.assistChance) ? pick(att, C.assistLineWeight, shooter.id) : null;
      emit({ type: "goal", team: att, playerId: shooter.id, assistId: assister?.id, score: { ...score } });
      return;
    }
    teams[def].stats.saves++;
    emit({ type: "save", team: att, playerId: shooter.id, keeperId: keeper.id });
    if (rng.chance(C.cornerAfterSave)) {
      teams[att].stats.corners++;
      emit({ type: "corner", team: att });
    }
  }

  /** The player leaves the pitch for good; the team plays on with one man less and its strength is recalculated. */
  function sendOff(side: Side, player: MatchPlayer): void {
    const t = teams[side];
    if (t.onPitch.length <= C.cards.minPlayers) return;
    emit({ type: "red_card", team: side, playerId: player.id });
    t.onPitch = t.onPitch.filter((p) => p.id !== player.id);
    t.strength = computeStrength(t.onPitch);
  }

  /** After a foul: a direct red card, a yellow card, or nothing. A second yellow card for the same player is a red card. */
  function discipline(side: Side, player: MatchPlayer): void {
    if (lineOf(player.position) === "GK") return; // goalkeepers never foul in this engine, but never send one off
    if (rng.chance(C.cards.redChance)) {
      sendOff(side, player);
      return;
    }
    if (!rng.chance(C.cards.yellowChance)) return;
    emit({ type: "yellow_card", team: side, playerId: player.id });
    if (teams[side].yellowed.has(player.id)) sendOff(side, player);
    else teams[side].yellowed.add(player.id);
  }

  /**
   * Takes over the slot AND the rating of the player he replaces, so a change never alters team strength
   * (GAME_DESIGN.md v1.13: the bench counts through the bench bonus, applied by the caller).
   */
  function bringOn(side: Side, index: number, coming: MatchPlayer): void {
    const t = teams[side];
    const leaving = t.onPitch[index];
    t.onPitch[index] = { ...coming, position: leaving.position, rating: leaving.rating };
    t.bench.splice(t.bench.indexOf(coming), 1);
    t.fresh.add(coming.id);
    t.subsUsed++;
    emit({ type: "substitution", team: side, playerId: coming.id, outId: leaving.id });
  }

  /**
   * Automatic, like for like (the formation stays). The score decides which line gets fresh legs first:
   * behind -> attack, ahead -> defence, level -> any line.
   */
  function trySubstitution(side: Side): void {
    const t = teams[side];
    if (t.subsUsed >= C.substitutions.max) return;
    const lead = score[side] - score[other(side)];
    const order: Line[] = lead < 0 ? ["ATT", "MID", "DEF"] : ["DEF", "MID", "ATT"];
    let best: { out: number; coming: MatchPlayer; rank: number; gain: number } | null = null;
    for (const [out, starter] of t.onPitch.entries()) {
      if (starter.position === "GK" || t.fresh.has(starter.id)) continue;
      const line = lineOf(starter.position);
      const rank = lead === 0 ? 0 : order.indexOf(line);
      for (const coming of t.bench) {
        if (lineOf(coming.position) !== line) continue;
        const gain = coming.rating - starter.rating; // best bench player for the weakest starter
        if (!best || rank < best.rank || (rank === best.rank && gain > best.gain)) best = { out, coming, rank, gain };
      }
    }
    if (best) bringOn(side, best.out, best.coming);
  }

  /** The best attacking player on the pitch takes it. */
  function penalty(att: Side): void {
    const def = other(att);
    emit({ type: "penalty", team: att });
    const outfield = teams[att].onPitch.filter((p) => p.position !== "GK");
    const taker = outfield.reduce((best, p) => (lineOf(p.position) !== "DEF" && p.rating > best.rating ? p : best), outfield[outfield.length - 1]);
    const keeper = keeperOf(def);
    teams[att].stats.shots++;
    const g = C.penaltyGoal;
    if (rng.chance(clamp(g.base + g.perRating * (taker.rating - keeper.rating), g.min, g.max))) {
      teams[att].stats.shotsOnTarget++;
      teams[att].stats.goals++;
      score[att]++;
      emit({ type: "goal", team: att, playerId: taker.id, score: { ...score } });
      return;
    }
    emit({ type: "penalty_miss", team: att, playerId: taker.id, keeperId: keeper.id });
  }

  /** An injured outfield player leaves; a substitute of the same line (else any outfield one) replaces him. */
  function injure(side: Side): void {
    const t = teams[side];
    const outfield = t.onPitch.filter((p) => p.position !== "GK");
    if (outfield.length === 0 || t.onPitch.length <= C.cards.minPlayers) return;
    const hurt = outfield[rng.int(outfield.length)];
    emit({ type: "injury", team: side, playerId: hurt.id });
    const fit = t.bench.filter((p) => p.position !== "GK").sort((a, b) => Number(lineOf(b.position) === lineOf(hurt.position)) - Number(lineOf(a.position) === lineOf(hurt.position)) || b.rating - a.rating);
    const coming = t.subsUsed < C.substitutions.max ? fit[0] : undefined;
    const index = t.onPitch.indexOf(hurt);
    if (coming) {
      bringOn(side, index, coming); // same rating: strength does not change
      return;
    }
    t.onPitch.splice(index, 1);
    t.strength = computeStrength(t.onPitch);
  }

  function tick(): void {
    const midDiff = teams.home.strength.midfield - teams.away.strength.midfield;
    const pHome = clamp(0.5 + C.possession.perRating * midDiff, C.possession.min, C.possession.max);
    const owner: Side = rng.chance(pHome) ? "home" : "away";
    possessionTicks[owner]++;

    if (rng.chance(C.foulPerTick)) {
      const fouling = rng.chance(C.foulByDefendingShare) ? other(owner) : owner;
      teams[fouling].stats.fouls++;
      const fouler = pick(fouling, C.foulLineWeight);
      emit({ type: "foul", team: fouling, playerId: fouler.id });
      discipline(fouling, fouler);
      if (rng.chance(C.injuryChance)) injure(other(fouling));
      if (fouling !== owner && rng.chance(C.penaltyChance)) penalty(owner);
    }
    if (rng.chance(C.offsidePerTick)) {
      teams[owner].stats.offsides++;
      emit({ type: "offside", team: owner, playerId: pick(owner, C.shooterLineWeight).id });
    }
    if (rng.chance(C.attackPerTick)) attack(owner);
  }

  const span = (r: { min: number; max: number }): number => r.min + rng.int(r.max - r.min + 1);
  const addedFirst = span(C.addedTime.firstHalf);
  const addedSecond = span(C.addedTime.secondHalf);

  emit({ type: "kickoff" });
  for (let m = 1; m <= 45 + addedFirst; m++) {
    minute = Math.min(m, 45);
    extra = m > 45 ? m - 45 : 0;
    tick();
  }
  emit({ type: "halftime" });
  for (let m = 46; m <= 90 + addedSecond; m++) {
    minute = Math.min(m, 90);
    extra = m > 90 ? m - 90 : 0;
    if (extra === 0) {
      for (const side of ["home", "away"] as const) {
        if (teams[side].plannedSubMinutes.includes(minute)) trySubstitution(side);
      }
    }
    tick();
  }
  emit({ type: "fulltime", score: { ...score } });

  const total = possessionTicks.home + possessionTicks.away;
  const homePossession = Math.round((100 * possessionTicks.home) / total);
  const statsOf = (side: Side): TeamStats => ({
    possession: side === "home" ? homePossession : 100 - homePossession,
    ...teams[side].stats,
  });

  return {
    seed: input.seed,
    score: { ...score },
    winner: score.home > score.away ? "home" : score.home < score.away ? "away" : "draw",
    events,
    stats: { home: statsOf("home"), away: statsOf("away") },
    strength: kickoffStrength,
    substitutions: { home: teams.home.subsUsed, away: teams.away.subsUsed },
  };
}
