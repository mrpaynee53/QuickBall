// Pure helpers for the live broadcast: when each event is shown, and the running score.
// The server already decided everything; this only paces the stored event log.
import type { MatchEvent } from "../../engine/match/types.ts";

/** Every match is replayed in 3 minutes (GAME_DESIGN.md section 7, owner decision). */
export const REPLAY_TOTAL_MS = 180_000;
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

/** Screen time of a match minute with a shot or a corner, compared with a quiet one. */
const SHOT_WEIGHT = 4;
const CORNER_WEIGHT = 4;
/** Fixed pauses: the opening kickoff, the goal celebration and restart, and the half-time break. */
export const OPENING_PAUSE_MS = 2200;
export const GOAL_PAUSE_MS = 3500;
export const HALFTIME_PAUSE_MS = 3000;
const SHOT_TYPES: ReadonlySet<MatchEvent["type"]> = new Set(["goal", "save", "miss", "post", "penalty_miss"]);

/**
 * The running match clock ("12'", "45+2'") at `elapsed`. It ticks through the quiet minutes too, so it never
 * jumps from one event to the next, and it stands still during the pauses.
 */
export function minuteAt(events: readonly MatchEvent[], elapsed: number, totalMs = REPLAY_TOTAL_MS): string {
  const { at } = timeline(events, totalMs);
  let clock = 0;
  while (clock + 1 < at.length && at[clock + 1] <= elapsed) clock++;
  const half = events.find((e) => e.type === "halftime");
  const firstAdded = half?.extra ?? 0;
  const second = half !== undefined && clock > 45 + firstAdded;
  const minute = second ? clock - firstAdded : clock;
  const full = second ? 90 : 45;
  return minuteLabel({ minute: Math.min(minute, full), extra: Math.max(0, minute - full) });
}

/**
 * Milliseconds after the start of the broadcast at which each event appears. The pauses are taken out of
 * the total first, the rest is shared between the match minutes, so the total length stays the same.
 */
export function eventTimes(events: readonly MatchEvent[], totalMs = REPLAY_TOTAL_MS): number[] {
  return timeline(events, totalMs).times;
}

/** Screen time of every match minute (`at`) and of every event (`times`). */
function timeline(events: readonly MatchEvent[], totalMs: number): { at: number[]; times: number[] } {
  const clocks = eventClocks(events);
  const total = clocks[clocks.length - 1] ?? 0;
  const weights: number[] = Array.from({ length: total + 1 }, (_, i) => (i === 0 ? 0 : 1));
  const goals = new Set<number>();
  const breaks = new Set<number>();
  events.forEach((e, i) => {
    const clock = clocks[i];
    if (clock > 0 && SHOT_TYPES.has(e.type)) weights[clock] = Math.max(weights[clock], SHOT_WEIGHT);
    if (e.type === "corner" && clock < total) weights[clock + 1] = Math.max(weights[clock + 1], CORNER_WEIGHT);
    if (e.type === "goal") goals.add(clock);
    if (e.type === "halftime") breaks.add(clock);
  });
  let sum = 0;
  const upTo = weights.map((w) => (sum += w));
  const pauses: number[] = weights.map((_, c) => (c === 0 && total > 0 ? OPENING_PAUSE_MS : 0) + (goals.has(c) ? GOAL_PAUSE_MS : 0) + (breaks.has(c) ? HALFTIME_PAUSE_MS : 0));
  // A very high scoring match gets shorter pauses instead of running out of time for the play.
  const wanted = pauses.reduce((a, b) => a + b, 0);
  const scale = wanted > totalMs * 0.45 ? (totalMs * 0.45) / wanted : 1;
  let waited = 0;
  const before = pauses.map((p) => {
    const value = waited;
    waited += p * scale;
    return value;
  });
  const playMs = totalMs - waited;
  const at = upTo.map((u, c) => (sum > 0 ? Math.round((u / sum) * playMs + before[c]) : 0));
  const times = events.map((e, i) => {
    const c = clocks[i];
    // A whistle in the same minute as a goal waits for the celebration.
    const late = (e.type === "halftime" || e.type === "fulltime") && goals.has(c) ? GOAL_PAUSE_MS * scale : 0;
    return sum > 0 ? Math.round((upTo[c] / sum) * playMs + before[c] + late) : 0;
  });
  return { at, times };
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
