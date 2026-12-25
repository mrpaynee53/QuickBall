"use client";

import { useSyncExternalStore } from "react";

export type Pulse = { unread: number; bySender: Record<string, number>; live: string | null; coins?: number };

const EMPTY: Pulse = { unread: 0, bySender: {}, live: null };
let current = EMPTY;
const listeners = new Set<() => void>();

export function setPulse(next: Pulse): void {
  if (JSON.stringify(next) === JSON.stringify(current)) return;
  current = next;
  listeners.forEach((l) => l());
}

export function usePulse(): Pulse {
  return useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => void listeners.delete(l);
    },
    () => current,
    () => EMPTY,
  );
}

/** A campaign match the player skipped to the result is no longer "in progress" for them. */
const SKIPPED_KEY = "qb_skipped_match";
export function markSkipped(matchId: string): void {
  try { sessionStorage.setItem(SKIPPED_KEY, matchId); } catch {}
  if (current.live?.endsWith(`/${matchId}`)) setPulse({ ...current, live: null });
}
export function isSkipped(matchId: string): boolean {
  try { return sessionStorage.getItem(SKIPPED_KEY) === matchId; } catch { return false; }
}

/** Coins of the match being watched: already paid on the server, hidden from the balance until full time. */
let held = 0;
export function holdCoins(amount: number): void {
  held = amount;
  listeners.forEach((l) => l());
}
export function useHeldCoins(): number {
  return useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => void listeners.delete(l);
    },
    () => held,
    () => 0,
  );
}
