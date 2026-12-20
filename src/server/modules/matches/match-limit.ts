// Daily limit for friend (invited) matches. Pure rules: no database, no framework imports.
// Owner decision: 5 friend matches per day; the match counts for BOTH players, and a player
// whose limit is used up cannot be invited. Bot matches have no daily limit.
// The day is the Turkey day (tasks-logic.ts: turkeyDayStart). The service counts today's
// played friend matches of each player and passes the numbers in here.

export const DAILY_FRIEND_MATCH_LIMIT = 5;

export type LimitStatus = { used: number; limit: number; remaining: number; reached: boolean };

export function friendMatchLimitStatus(playedToday: number): LimitStatus {
  const used = Math.max(0, Math.floor(playedToday));
  const remaining = Math.max(0, DAILY_FRIEND_MATCH_LIMIT - used);
  return { used, limit: DAILY_FRIEND_MATCH_LIMIT, remaining, reached: remaining === 0 };
}

export type StartCheck = { ok: true } | { ok: false; who: "host" | "guest"; error: string };

/** Both players need a free slot. The host is checked first. */
export function canStartFriendMatch(hostPlayedToday: number, guestPlayedToday: number): StartCheck {
  if (friendMatchLimitStatus(hostPlayedToday).reached) {
    return { ok: false, who: "host", error: `Bugünkü ${DAILY_FRIEND_MATCH_LIMIT} arkadaş maçı hakkın doldu.` };
  }
  if (friendMatchLimitStatus(guestPlayedToday).reached) {
    return { ok: false, who: "guest", error: "Rakibinin bugünkü maç hakkı doldu." };
  }
  return { ok: true };
}
