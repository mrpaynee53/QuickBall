// Pure daily-task rules (GAME_DESIGN.md section 3). No database, no framework imports.
// Tasks are never stored: progress is counted from today's records, so the reset is automatic.

/** Turkey has used a fixed UTC+3 since 2016 (no daylight saving). */
const TURKEY_OFFSET_MS = 3 * 60 * 60 * 1000;
const DAY_MS = 24 * 60 * 60 * 1000;

/** Start of the current Turkey day (00:00 Turkey time) as a real instant. */
export function turkeyDayStart(now: Date): Date {
  const shifted = now.getTime() + TURKEY_OFFSET_MS;
  return new Date(Math.floor(shifted / DAY_MS) * DAY_MS - TURKEY_OFFSET_MS);
}

/** "2026-12-20": the Turkey calendar day of this instant. Used to give the daily reward once per day. */
export function turkeyDayKey(now: Date): string {
  return new Date(now.getTime() + TURKEY_OFFSET_MS).toISOString().slice(0, 10);
}

export function nextTurkeyReset(now: Date): Date {
  return new Date(turkeyDayStart(now).getTime() + DAY_MS);
}

export type TaskId = "bulk_claim" | "hourly_claims" | "win_match" | "sell_card" | "play_match";

/** matchesPlayed and matchWins count today's finished matches; they only matter once the match tasks are active. */
export type TaskCounts = { bulkClaims: number; hourlyClaims: number; cardSales: number; matchesPlayed?: number; matchWins?: number };

export type TaskView = {
  id: TaskId;
  title: string;
  progress: number;
  target: number;
  done: boolean;
  /** Match tasks stay inactive until the match system exists. */
  active: boolean;
};

export type DailyTasks = {
  tasks: TaskView[];
  completedActive: number;
  /** The Gold Pack reward is locked until all five tasks are active and completable (GAME_DESIGN.md). */
  rewardUnlocked: boolean;
  allDone: boolean;
};

export function computeDailyTasks(counts: TaskCounts, matchesExist = false): DailyTasks {
  const make = (id: TaskId, title: string, count: number, target: number, active: boolean): TaskView => ({
    id,
    title,
    progress: active ? Math.min(count, target) : 0,
    target,
    done: active && count >= target,
    active,
  });
  const tasks = [
    make("bulk_claim", "12 saatlik Bulk Claim kullan", counts.bulkClaims, 1, true),
    make("hourly_claims", "3 kez Saatlik Claim kullan", counts.hourlyClaims, 3, true),
    make("win_match", "Bir maç kazan", counts.matchWins ?? 0, 1, matchesExist),
    make("sell_card", "Bir kart sat", counts.cardSales, 1, true),
    make("play_match", "Bir maç oyna", counts.matchesPlayed ?? 0, 1, matchesExist),
  ];
  return {
    tasks,
    completedActive: tasks.filter((t) => t.done).length,
    rewardUnlocked: tasks.every((t) => t.active),
    allDone: tasks.every((t) => t.done),
  };
}
