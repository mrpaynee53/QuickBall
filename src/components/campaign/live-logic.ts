// Replaying a finished match as a broadcast. Pure and display only: the server has already decided everything.
import type { CommentaryLine } from "../../server/modules/matches/commentary.ts";

/** Real time of a whole match (GAME_DESIGN.md section 7: 2-3 minutes). */
export const BROADCAST_MS = 150_000;

/** Stoppage minutes of both halves, read from the half-time and full-time lines (always the last one). */
function added(lines: readonly CommentaryLine[]) {
  const first = lines.find((l) => l.minute === 45 && l.halftime)?.extra ?? 0;
  const second = lines[lines.length - 1]?.extra ?? 0;
  return { first, second };
}

export function totalTicks(lines: readonly CommentaryLine[]): number {
  const a = added(lines);
  return 90 + a.first + a.second;
}

function tickOf(line: CommentaryLine, firstAdded: number): number {
  return line.minute <= 45 ? line.minute + line.extra : firstAdded + line.minute + line.extra;
}

/** What the viewer may see after `tick` played minutes. */
export function broadcastAt(lines: readonly CommentaryLine[], tick: number) {
  const a = added(lines);
  const total = totalTicks(lines);
  const shown = lines.filter((l, i) => (i === lines.length - 1 ? tick >= total : tickOf(l, a.first) <= tick));
  const goals = (side: "home" | "away") => shown.filter((l) => l.goal && l.side === side).length;
  const secondHalf = tick > 45 + a.first;
  const minute = secondHalf ? tick - a.first : tick;
  const end = secondHalf ? 90 : 45;
  return {
    shown,
    score: { home: goals("home"), away: goals("away") },
    clock: minute > end ? `${end}+${minute - end}'` : `${minute}'`,
    finished: tick >= total,
  };
}
