// Friend (invited) match rewards per day. Pure rules: no database, no framework imports.
// Owner decision: friend matches are unlimited, but only a player's first 5 of the day pay anything
// (win reward, draw coins and goal bonus). Counted per player; the day is the Turkey day.

export const REWARDED_FRIEND_MATCHES_PER_DAY = 5;

/** `playedBefore` = this player's friend matches already played today, without the current one. */
export function isRewardedMatch(playedBefore: number): boolean {
  return playedBefore < REWARDED_FRIEND_MATCHES_PER_DAY;
}
