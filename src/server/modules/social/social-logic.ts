// Pure social rules: friend search, friend/match action parsing, invite timing.
// No database, no framework imports, so it can be unit-tested with node:test.

export const SEARCH_MIN_LENGTH = 3;
export const SEARCH_MAX_LENGTH = 20;
export const SEARCH_LIMIT = 8;
/** A player can have at most this many unanswered outgoing friend requests (spam guard). */
export const MAX_PENDING_REQUESTS = 20;
/** A match invite stays open for 10 minutes (owner decision). */
export const INVITE_TTL_MS = 10 * 60 * 1000;

/** TEMPORARY test bot. The bot account has this value as its passwordHash: it is not a bcrypt hash, so nobody can log in as it. */
export const BOT_PASSWORD_MARKER = "!bot-account";
export type BotLevel = "easy" | "medium" | "hard";

/** Both ids sorted and joined: A->B and B->A are the same friendship row. */
export function pairKey(a: string, b: string): string {
  return a < b ? `${a}:${b}` : `${b}:${a}`;
}

/** Same alphabet as usernames (lib/validation.ts). Null when the query cannot match anyone. */
export function parseSearchQuery(input: unknown): string | null {
  if (typeof input !== "string") return null;
  const q = input.trim().toLowerCase();
  if (q.length < SEARCH_MIN_LENGTH || q.length > SEARCH_MAX_LENGTH) return null;
  return /^[a-z0-9_]+$/.test(q) ? q : null;
}

export type FriendAction =
  | { action: "request"; username: string }
  | { action: "accept" | "reject" | "remove"; friendshipId: string };

export type MatchAction =
  | { action: "invite"; friendshipId: string }
  | { action: "bot"; level: BotLevel }
  | { action: "accept" | "decline" | "cancel"; matchId: string };

const idOf = (v: unknown): string | null => (typeof v === "string" && v.length > 0 && v.length <= 64 ? v : null);

export function parseFriendAction(body: Record<string, unknown> | null): FriendAction | null {
  if (!body) return null;
  const a = body.action;
  if (a === "request") {
    const username = body.username;
    return typeof username === "string" && username.length <= 64 ? { action: "request", username } : null;
  }
  if (a === "accept" || a === "reject" || a === "remove") {
    const friendshipId = idOf(body.friendshipId);
    return friendshipId ? { action: a, friendshipId } : null;
  }
  return null;
}

export function parseMatchAction(body: Record<string, unknown> | null): MatchAction | null {
  if (!body) return null;
  const a = body.action;
  if (a === "invite") {
    const friendshipId = idOf(body.friendshipId);
    return friendshipId ? { action: "invite", friendshipId } : null;
  }
  if (a === "bot") {
    const level = body.level;
    return level === "easy" || level === "medium" || level === "hard" ? { action: "bot", level } : null;
  }
  if (a === "accept" || a === "decline" || a === "cancel") {
    const matchId = idOf(body.matchId);
    return matchId ? { action: a, matchId } : null;
  }
  return null;
}

/** Whole minutes left on an invite, rounded up; 0 when it has expired. */
export function minutesLeft(expiresAt: Date, now: Date): number {
  return Math.max(0, Math.ceil((expiresAt.getTime() - now.getTime()) / 60_000));
}

export type Side = "home" | "away";

/** Result of a finished match from one side's point of view. */
export function resultFor(side: Side, winner: string | null): "win" | "loss" | "draw" {
  if (winner === "home" || winner === "away") return winner === side ? "win" : "loss";
  return "draw";
}
