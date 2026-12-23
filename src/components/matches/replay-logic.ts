// Pure helpers for the live broadcast: when each event is shown, and the running score.
// The server already decided everything; this only paces the stored event log.
import type { MatchEvent } from "../../engine/match/types.ts";

/** Every match is replayed in 1 minute 50 seconds (GAME_DESIGN.md section 7, owner decision). */
export const REPLAY_TOTAL_MS = 110_000;
/** Friend matches start this long after both players are ready, so the screens kick off together. */
export const LIVE_LEAD_MS = 3_000;

/**
 * Match clock of every event, never going backwards. First-half stoppage time (45+N) sits before the
 * second half, so minute 46 of the second half comes after 45+N of the first.
 */
export function eventClocks(events: readonly MatchEvent[]): number[] {
  const firstAdded = events.find((e) => e.type === "halftime")?.extra ?? 0;
  let secondHalf = false;
  let last = 0;
  return events.map((e) => {
    let clock: number;
    if (e.type === "halftime") {
      clock = 45 + e.extra;
      secondHalf = true;
    } else {
      clock = (secondHalf ? firstAdded : 0) + e.minute + e.extra;
    }
    last = Math.max(last, clock);
    return last;
  });
}

/** Screen time of a match minute compared with a quiet one. */
const SHOT_WEIGHT = 3;
const HALFTIME_WEIGHT = 5;
/** The minute after a goal (celebration, kickoff) or a corner needs room for that scene. */
const AFTER_GOAL_WEIGHT = 3.5;
const AFTER_CORNER_WEIGHT = 3;
const SHOT_TYPES: ReadonlySet<MatchEvent["type"]> = new Set(["goal", "save", "miss", "post", "penalty_miss"]);

/**
 * Milliseconds after the start of the broadcast at which each event appears. Minutes with a shot and the
 * half-time break get more screen time, quiet minutes pass faster; the total length stays the same.
 */
export function eventTimes(events: readonly MatchEvent[], totalMs = REPLAY_TOTAL_MS): number[] {
  const clocks = eventClocks(events);
  const total = clocks[clocks.length - 1] ?? 0;
  const weights: number[] = Array.from({ length: total + 1 }, (_, i) => (i === 0 ? 0 : 1));
  events.forEach((e, i) => {
    const clock = clocks[i];
    if (clock > 0 && SHOT_TYPES.has(e.type)) weights[clock] = Math.max(weights[clock], SHOT_WEIGHT);
    if (e.type === "goal" && clock < total) weights[clock + 1] = Math.max(weights[clock + 1], AFTER_GOAL_WEIGHT);
    if (e.type === "corner" && clock < total) weights[clock + 1] = Math.max(weights[clock + 1], AFTER_CORNER_WEIGHT);
    // The break is the pause between the half-time whistle and the next minute.
    if (e.type === "halftime" && clock < total) weights[clock + 1] = Math.max(weights[clock + 1], HALFTIME_WEIGHT);
  });
  let sum = 0;
  const upTo = weights.map((w) => (sum += w));
  return clocks.map((c) => (sum > 0 ? Math.round((upTo[c] / sum) * totalMs) : 0));
}

/** Score after the first `count` events (read from the goal events the engine stored). */
export function scoreAfter(events: readonly MatchEvent[], count: number): { home: number; away: number } {
  let score = { home: 0, away: 0 };
  for (const e of events.slice(0, count)) {
    if (e.type === "goal" && e.score) score = { ...e.score };
  }
  return score;
}

/** "12'" or "45+2'". */
export function minuteLabel(e: Pick<MatchEvent, "minute" | "extra">): string {
  return `${e.minute}${e.extra ? `+${e.extra}` : ""}'`;
}

/** Goal scorers of one side among the first `count` events, in order of the first goal, each with all minutes. */
export function scorers(events: readonly MatchEvent[], count: number, side: "home" | "away"): { playerId: string; minutes: string[] }[] {
  const order: string[] = [];
  const minutes = new Map<string, string[]>();
  for (const e of events.slice(0, count)) {
    if (e.type !== "goal" || e.team !== side || !e.playerId) continue;
    if (!minutes.has(e.playerId)) {
      minutes.set(e.playerId, []);
      order.push(e.playerId);
    }
    minutes.get(e.playerId)!.push(minuteLabel(e));
  }
  return order.map((playerId) => ({ playerId, minutes: minutes.get(playerId)! }));
}
