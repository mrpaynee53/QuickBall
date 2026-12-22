"use client";

import { useSyncExternalStore } from "react";

export type Pulse = { unread: number; bySender: Record<string, number> };

const EMPTY: Pulse = { unread: 0, bySender: {} };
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
