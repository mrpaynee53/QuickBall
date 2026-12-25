// Friend (invited) match rewards per day. Pure rules: no database, no framework imports.
// Owner decision: friend matches are unlimited, but a player is paid only until 5 wins or draws that day
// (win reward, draw coins and goal bonus). A lost match does not use up one of the 5. Turkey day.

export const REWARDED_FRIEND_MATCHES_PER_DAY = 5;

/** `playedBefore` = this player's friend matches won or drawn today, without the current one. */
export function isRewardedMatch(playedBefore: number): boolean {
  return playedBefore < REWARDED_FRIEND_MATCHES_PER_DAY;
}
