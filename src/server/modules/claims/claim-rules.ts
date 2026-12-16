// Pure claim rules (GAME_DESIGN.md section 3, v1.7). No database, no framework imports.
// Cooldown counts from the last claim of that kind. Claim pool = ALL cards, equal probability.

export type ClaimKind = "hourly" | "bulk";

export const CLAIM_CONFIG = {
  hourly: { cooldownMs: 60 * 60 * 1000, cardCount: 1 },
  bulk: { cooldownMs: 12 * 60 * 60 * 1000, cardCount: 5 },
} as const;

export function parseClaimKind(input: unknown): ClaimKind | null {
  return input === "hourly" || input === "bulk" ? input : null;
}

export type ClaimStatus = { ready: true } | { ready: false; remainingMs: number; availableAt: Date };

/** Ready when never claimed, or when the full cooldown has passed (the exact boundary is ready). */
export function getClaimStatus(kind: ClaimKind, lastClaimAt: Date | null, now: Date): ClaimStatus {
  if (!lastClaimAt) return { ready: true };
  const availableAtMs = lastClaimAt.getTime() + CLAIM_CONFIG[kind].cooldownMs;
  const remainingMs = availableAtMs - now.getTime();
  if (remainingMs <= 0) return { ready: true };
  return { ready: false, remainingMs, availableAt: new Date(availableAtMs) };
}

/** Equal probability for every card: independent uniform draws, the same card may repeat (like packs). */
export function pickClaimCardIds(poolIds: readonly string[], count: number, randomInt: (max: number) => number): string[] {
  if (poolIds.length === 0) throw new Error("Claim pool is empty");
  const picked: string[] = [];
  for (let i = 0; i < count; i++) picked.push(poolIds[randomInt(poolIds.length)]);
  return picked;
}

/** 3_725_000 ms -> "01:02:05". Rounds up, so the display never shows 00:00:00 before the claim is ready. */
export function formatCountdown(ms: number): string {
  const total = Math.max(0, Math.ceil(ms / 1000));
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const sec = total % 60;
  return [h, m, sec].map((n) => String(n).padStart(2, "0")).join(":");
}
