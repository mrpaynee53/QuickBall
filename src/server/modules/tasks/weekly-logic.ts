// Pure weekly-task rules. The week starts Monday 00:00 Turkey time.
import { turkeyDayKey, turkeyDayStart } from "./tasks-logic.ts";

const DAY_MS = 24 * 60 * 60 * 1000;

export function turkeyWeekStart(now: Date): Date {
  const weekday = new Date(`${turkeyDayKey(now)}T00:00:00Z`).getUTCDay(); // 0 = Sunday
  return new Date(turkeyDayStart(now).getTime() - ((weekday + 6) % 7) * DAY_MS);
}

/** The seven Turkey day keys ("2026-12-21") of the current week. */
export function turkeyWeekDayKeys(now: Date): string[] {
  const start = turkeyWeekStart(now).getTime();
  return Array.from({ length: 7 }, (_, i) => turkeyDayKey(new Date(start + i * DAY_MS)));
}

export type WeeklyCounts = { played: number; wins: number; friendMatches: number; dailyRewards: number };

export function computeWeeklyTasks(c: WeeklyCounts) {
  const tasks = (
    [
      ["play", "15 maç oyna", c.played, 15],
      ["win", "8 maç kazan", c.wins, 8],
      ["friend", "Arkadaşınla 3 maç yap", c.friendMatches, 3],
      ["daily", "5 gün günlük ödülü al", c.dailyRewards, 5],
    ] as const
  ).map(([id, title, count, target]) => ({ id, title, target, progress: Math.min(count, target), done: count >= target }));
  return { tasks, allDone: tasks.every((t) => t.done) };
}

/** A record at exactly midnight belongs only to the new week. */
export function weeklyWindow(now: Date) {
  const gte = turkeyWeekStart(now);
  return { gte, lt: new Date(gte.getTime() + 7 * DAY_MS) };
}
