// Friend matches: invite, accept (the server plays the match once both are ready), decline, cancel, read. Server only.
// The result is decided here by the pure engine in src/engine/match and stored with its seed and event log;
// the browser only replays the log (ARCHITECTURE.md section 4). No coins or packs are given yet (owner: rewards later).
import { upgraded } from "@/server/modules/upgrades/upgrade-logic";
import { randomInt, randomUUID } from "node:crypto";
import type { Prisma } from "@prisma/client";
import { prisma } from "@/server/db/client";
import { simulateMatch } from "@/engine/match";
import type { MatchEvent, MatchPlayer, MatchTeam, Position as EnginePosition, Side, TeamStats } from "@/engine/match";
import { applyCoinChange, lockUser } from "@/server/modules/economy/service";
import { DEFAULT_FORMATION, STARTER_COUNT, SLOT_COUNT, formationLayout, getFormation } from "@/server/modules/squad/formations";
import { BOT_PASSWORD_MARKER, INVITE_TTL_MS, minutesLeft, pairKey, resultFor, type BotLevel, type MatchAction } from "@/server/modules/social/social-logic";
import { buildBotTeam } from "./bot-team";
import { payGoalBonus } from "./goal-bonus";
import { matchKits } from "@/lib/kit";
import { payoutFor } from "@/server/modules/bets/bet-logic";
import { isRewardedMatch, REWARDED_FRIEND_MATCHES_PER_DAY } from "./match-limit";
import { turkeyDayStart } from "@/server/modules/tasks/tasks-logic";
import { matchOdds } from "@/server/modules/bets/bet-logic";
import { buildUserTeam, type SquadCopy } from "./user-team";
import { getLearnedPositions } from "@/server/modules/positions/service";
import { withLearnedPositions } from "@/server/modules/positions/position-logic";
import { LIVE_LEAD_MS, REPLAY_TOTAL_MS } from "@/components/matches/replay-logic";
import { tally } from "./history-logic";
import { computeSideStats } from "./stats-logic";
import { encodeReward, rewardsFor, type Reward } from "./reward-logic";

type Fail = { ok: false; error: string; status: number };
export type Result<T> = { ok: true; value: T } | Fail;
const fail = (error: string, status: number): Fail => ({ ok: false, error, status });
const ok = <T>(value: T): Result<T> => ({ ok: true, value });

type SquadDb = Pick<typeof prisma, "squad">;

type LoadedTeam = { team: MatchTeam; cardIds: Record<string, string> };

/**
 * Snapshot of the squad with its copy-specific upgrades and chemistry.
 * Maps user card IDs to editions for the match record.
 */
async function loadTeam(db: SquadDb, userId: string): Promise<LoadedTeam | null> {
  const squad = await db.squad.findUnique({
    where: { userId },
    select: {
      formation: true,
      user: { select: { clubName: true, displayName: true } },
      slots: {
        select: {
          slotIndex: true,
          userCard: {
            select: {
              id: true,
              shirtNumber: true,
              upgrade: true,
              card: { select: { id: true, playerName: true, category: true, isHolo: true, ovr: true, positions: true, country: true, club: true, league: true } },
            },
          },
        },
      },
    },
  });
  if (!squad) return null;
  const learned = await getLearnedPositions(userId, squad.slots.map((s) => s.userCard.card.id));
  const slots: SquadCopy[] = Array.from({ length: SLOT_COUNT }, () => null);
  const cardIds: Record<string, string> = {};
  for (const s of squad.slots) {
    slots[s.slotIndex] = { userCardId: s.userCard.id, card: withLearnedPositions(upgraded(s.userCard.card, s.userCard.upgrade), learned), number: s.userCard.shirtNumber };
    cardIds[s.userCard.id] = s.userCard.card.id;
  }
  // Shared with campaign and draft.
  const built = buildUserTeam(squad.user.clubName ?? squad.user.displayName, squad.formation, slots);
  return built.ok ? { team: built.team, cardIds } : null;
}

/** Pays one reward: coins go through the ledger, a pack goes to the unopened packs. Throwing rolls the whole match back. */
async function applyReward(tx: Prisma.TransactionClient, userId: string, reward: Reward, matchId: string, side: Side): Promise<void> {
  if (reward.kind === "COIN") {
    const balance = await applyCoinChange(tx, userId, reward.amount, "MATCH_REWARD", `match:${matchId}:${side}`);
    if (balance === null) throw new Error("Match reward could not be paid");
  } else {
    await tx.unopenedPack.create({ data: { userId, pack: reward.pack, source: `match:${matchId}:${side}` } });
  }
}

/** Adds this match to the match record (appearances, goals, assists, cards) of the player's cards. Same transaction as the match. */
async function recordStats(tx: Prisma.TransactionClient, userId: string, loaded: LoadedTeam, events: MatchEvent[], side: Side): Promise<void> {
  for (const d of computeSideStats(loaded.team, loaded.cardIds, events, side)) {
    await tx.playerStat.upsert({
      where: { userId_cardId: { userId, cardId: d.cardId } },
      create: { userId, cardId: d.cardId, matches: d.matches, goals: d.goals, assists: d.assists, yellowCards: d.yellowCards, redCards: d.redCards },
      update: {
        matches: { increment: d.matches },
        goals: { increment: d.goals },
        assists: { increment: d.assists },
        yellowCards: { increment: d.yellowCards },
        redCards: { increment: d.redCards },
      },
    });
  }
}

const NO_SQUAD_SELF = "Maç için Takım sayfasında 11 oyuncuyu doldurman gerekiyor.";
const NO_SQUAD_OTHER = "Rakibin kadrosu eksik (11 oyuncu gerekli).";

async function invite(userId: string, friendshipId: string): Promise<Result<{ matchId: string }>> {
  const fr = await prisma.friendship.findFirst({
    where: { id: friendshipId, status: "ACCEPTED", OR: [{ requesterId: userId }, { addresseeId: userId }] },
    select: { requesterId: true, addresseeId: true },
  });
  if (!fr) return fail("Arkadaş bulunamadı.", 404);
  const friendId = fr.requesterId === userId ? fr.addresseeId : fr.requesterId;

  if (!(await loadTeam(prisma, userId))) return fail(NO_SQUAD_SELF, 409);

  return prisma.$transaction(async (tx): Promise<Result<{ matchId: string }>> => {
    await lockUser(tx, userId);
    const now = new Date();
    const open = await tx.match.findFirst({
      where: {
        status: "INVITED",
        expiresAt: { gt: now },
        OR: [
          { homeUserId: userId, awayUserId: friendId },
          { homeUserId: friendId, awayUserId: userId },
        ],
      },
      select: { homeUserId: true },
    });
    if (open) {
      return fail(open.homeUserId === userId ? "Bu arkadaşına zaten açık bir davetin var." : "Bu arkadaşın sana zaten maç daveti göndermiş. Sosyal ekranından kabul et.", 409);
    }
    const match = await tx.match.create({
      data: { homeUserId: userId, awayUserId: friendId, expiresAt: new Date(now.getTime() + INVITE_TTL_MS) },
      select: { id: true },
    });
    return ok({ matchId: match.id });
  });
}

/**
 * The player's friend matches won or drawn that kicked off earlier on the same Turkey day as `kickoff`.
 * Lost matches do not count towards the daily limit.
 * Decides whether the match starting at `kickoff` is still rewarded.
 */
function playedBefore(db: Pick<typeof prisma, "match">, userId: string, matchId: string, kickoff: Date): Promise<number> {
  return db.match.count({
    where: {
      id: { not: matchId },
      status: "PLAYED",
      kickoffAt: { gte: turkeyDayStart(kickoff), lte: kickoff },
      awayUser: { passwordHash: { not: BOT_PASSWORD_MARKER } },
      OR: [
        { homeUserId: userId, winner: { in: ["home", "draw"] } },
        { awayUserId: userId, winner: { in: ["away", "draw"] } },
      ],
    },
  });
}

async function accept(userId: string, matchId: string): Promise<Result<{ matchId: string }>> {
  return prisma.$transaction(
    async (tx): Promise<Result<{ matchId: string }>> => {
      const match = await tx.match.findFirst({
        where: { id: matchId, awayUserId: userId },
        select: { homeUserId: true, status: true, expiresAt: true },
      });
      if (!match) return fail("Davet bulunamadı.", 404);
      if (match.status !== "INVITED") return fail("Bu davet artık geçerli değil.", 409);
      if (match.expiresAt.getTime() <= Date.now()) return fail("Davetin süresi doldu.", 410);

      const friends = await tx.friendship.findUnique({ where: { pairKey: pairKey(userId, match.homeUserId) }, select: { status: true } });
      if (friends?.status !== "ACCEPTED") return fail("Artık arkadaş değilsiniz.", 409);

      // Both squads are read now, on the server: what the players edited since the invite counts.
      const away = await loadTeam(tx, userId);
      if (!away) return fail(NO_SQUAD_SELF, 409);
      const home = await loadTeam(tx, match.homeUserId);
      if (!home) return fail(NO_SQUAD_OTHER, 409);

      // Claim the invite: a double click or two tabs can play it only once (the second update finds count 0).
      const claimed = await tx.match.updateMany({
        where: { id: matchId, awayUserId: userId, status: "INVITED", expiresAt: { gt: new Date() } },
        data: { status: "PLAYED" },
      });
      if (claimed.count !== 1) return fail("Bu davet artık geçerli değil.", 409);

      // Only the squads are locked in now. The match is played when both press "ready" (so no result exists
      // while bets are open); the odds come from these squads.
      const odds = matchOdds(matchId, home.team, away.team);
      await tx.match.update({
        where: { id: matchId },
        data: {
          playedAt: new Date(),
          oddsHome: odds.home,
          oddsDraw: odds.draw,
          oddsAway: odds.away,
          lineups: { home: home.team, away: away.team, homeCards: home.cardIds, awayCards: away.cardIds } as unknown as Prisma.InputJsonValue,
        },
      });
      return ok({ matchId });
    },
    { timeout: 15_000 },
  );
}

/** Plays a started friend match from the squads locked in at accept, records it and pays the match rewards. */
async function playMatch(tx: Prisma.TransactionClient, matchId: string): Promise<void> {
  const m = await tx.match.findUniqueOrThrow({ where: { id: matchId }, select: { homeUserId: true, awayUserId: true, winner: true, lineups: true, kickoffAt: true } });
  if (m.winner) return; // accepted before this change: already played
  const l = m.lineups as unknown as { home: MatchTeam; away: MatchTeam; homeCards: Record<string, string>; awayCards: Record<string, string> };
  const seed = randomUUID();
  const result = simulateMatch({ seed, home: l.home, away: l.away });
  // Friend match rewards (GAME_DESIGN.md v1.9): drawn on the server with crypto randomness, not from the match seed.
  const drawn = rewardsFor(result.winner, (max) => randomInt(max));
  // Both players are locked in a fixed order so two matches of the same players can never wait for each other,
  // and two matches of one player cannot both count themselves as the fifth.
  for (const id of [m.homeUserId, m.awayUserId].sort()) await lockUser(tx, id);
  const kickoff = m.kickoffAt ?? new Date();
  const homePaid = isRewardedMatch(await playedBefore(tx, m.homeUserId, matchId, kickoff));
  const awayPaid = isRewardedMatch(await playedBefore(tx, m.awayUserId, matchId, kickoff));
  const rewards = { home: homePaid ? drawn.home : null, away: awayPaid ? drawn.away : null };
  await tx.match.update({
    where: { id: matchId },
    data: {
      seed,
      homeScore: result.score.home,
      awayScore: result.score.away,
      winner: result.winner,
      homeReward: rewards.home ? encodeReward(rewards.home) : null,
      awayReward: rewards.away ? encodeReward(rewards.away) : null,
      events: result.events as unknown as Prisma.InputJsonValue,
      stats: result.stats as unknown as Prisma.InputJsonValue,
    },
  });
  await recordStats(tx, m.homeUserId, { team: l.home, cardIds: l.homeCards }, result.events, "home");
  await recordStats(tx, m.awayUserId, { team: l.away, cardIds: l.awayCards }, result.events, "away");
  if (rewards.home) await applyReward(tx, m.homeUserId, rewards.home, matchId, "home");
  if (rewards.away) await applyReward(tx, m.awayUserId, rewards.away, matchId, "away");
  if (homePaid) await payGoalBonus(tx, m.homeUserId, result.score.home, matchId);
  if (awayPaid) await payGoalBonus(tx, m.awayUserId, result.score.away, matchId);
}

async function setStatus(where: Prisma.MatchWhereInput, status: "DECLINED" | "CANCELLED"): Promise<Result<{ done: true }>> {
  const res = await prisma.match.updateMany({ where: { ...where, status: "INVITED" }, data: { status } });
  return res.count === 1 ? ok({ done: true }) : fail("Davet bulunamadı.", 404);
}

export async function runMatchAction(userId: string, a: MatchAction): Promise<Result<{ matchId: string } | { done: true }>> {
  switch (a.action) {
    case "invite":
      return invite(userId, a.friendshipId);
    case "accept":
      return accept(userId, a.matchId);
    case "decline":
      return setStatus({ id: a.matchId, awayUserId: userId }, "DECLINED");
    case "cancel":
      return setStatus({ id: a.matchId, homeUserId: userId }, "CANCELLED");
    case "bot":
      return fail("Geçersiz istek.", 400); // handled by the route (owner-only), see playBotMatch
  }
}

/**
 * TEMPORARY test bot. The bot is a real User row nobody can log in as (its passwordHash is a marker, not a bcrypt hash).
 * It is found by that marker, never by username, so a player who registered "quickbot" first cannot take it over.
 * Created outside the transaction: a unique-name clash inside one would abort the whole transaction.
 */
async function getBotUserId(): Promise<string> {
  const found = await prisma.user.findFirst({ where: { passwordHash: BOT_PASSWORD_MARKER }, select: { id: true } });
  if (found) return found.id;
  for (const username of ["quickbot", `quickbot_${randomUUID().slice(0, 6)}`]) {
    try {
      const bot = await prisma.user.create({ data: { username, displayName: "Test Botu", passwordHash: BOT_PASSWORD_MARKER }, select: { id: true } });
      return bot.id;
    } catch (e) {
      if ((e as { code?: string }).code !== "P2002") throw e;
    }
  }
  throw new Error("Test bot account could not be created");
}

/** TEMPORARY: plays the player's own squad against the test bot at once and stores a finished match. No rewards. */
export async function playBotMatch(userId: string, level: BotLevel): Promise<Result<{ matchId: string }>> {
  const botId = await getBotUserId();
  return prisma.$transaction(
    async (tx): Promise<Result<{ matchId: string }>> => {
      await lockUser(tx, userId);
      const home = await loadTeam(tx, userId);
      if (!home) return fail(NO_SQUAD_SELF, 409);
      const away = buildBotTeam(level);
      const seed = randomUUID();
      const result = simulateMatch({ seed, home: home.team, away });
      const now = new Date();
      const match = await tx.match.create({
        data: {
          homeUserId: userId,
          awayUserId: botId,
          status: "PLAYED",
          expiresAt: now,
          playedAt: now,
          kickoffAt: now,
          seed,
          homeScore: result.score.home,
          awayScore: result.score.away,
          winner: result.winner,
          lineups: { home: home.team, away, homeCards: home.cardIds } as unknown as Prisma.InputJsonValue,
          events: result.events as unknown as Prisma.InputJsonValue,
          stats: result.stats as unknown as Prisma.InputJsonValue,
        },
        select: { id: true },
      });
      await recordStats(tx, userId, home, result.events, "home");
      return ok({ matchId: match.id });
    },
    { timeout: 15_000 },
  );
}

const PERSON = { username: true, displayName: true } as const;
const LOBBY_PERSON = { ...PERSON, clubName: true, clubLogo: true } as const;
const lobbyClub = (u: { displayName: string; clubName: string | null; clubLogo: string | null }) => ({ name: u.clubName ?? u.displayName, logo: u.clubLogo });

export type InviteRow = { matchId: string; username: string; displayName: string; minutesLeft: number };
/** A match the player invited someone to, which the friend accepted a moment ago. */
export type ReadyRow = { matchId: string; displayName: string };

/** How long an accepted invite is still offered as "watch now" on the Social page. */
const READY_WINDOW_MS = 5 * 60 * 1000;

/** Open (not expired) match invites: received and sent. Read only. */
export async function listInvites(userId: string, now = new Date()) {
  const rows = await prisma.match.findMany({
    where: { status: "INVITED", expiresAt: { gt: now }, OR: [{ homeUserId: userId }, { awayUserId: userId }] },
    orderBy: { createdAt: "desc" },
    select: { id: true, homeUserId: true, expiresAt: true, homeUser: { select: PERSON }, awayUser: { select: PERSON } },
  });
  const incoming: InviteRow[] = [];
  const outgoing: InviteRow[] = [];
  for (const r of rows) {
    const sent = r.homeUserId === userId;
    const other = sent ? r.awayUser : r.homeUser;
    (sent ? outgoing : incoming).push({ matchId: r.id, username: other.username, displayName: other.displayName, minutesLeft: minutesLeft(r.expiresAt, now) });
  }

  // Matches the friend accepted since the invite was sent: the inviter did not open the match page like the friend did,
  // so the Social page offers it (and jumps to it when it appears while the page is open). The test bot is left out.
  const readyRows = await prisma.match.findMany({
    where: {
      status: "PLAYED",
      homeUserId: userId,
      playedAt: { gte: new Date(now.getTime() - READY_WINDOW_MS) },
      awayUser: { passwordHash: { not: BOT_PASSWORD_MARKER } },
    },
    orderBy: { playedAt: "desc" },
    take: 5,
    select: { id: true, awayUser: { select: { displayName: true } } },
  });
  const ready: ReadyRow[] = readyRows.map((r) => ({ matchId: r.id, displayName: r.awayUser.displayName }));
  return { incoming, outgoing, ready };
}

export type FinishedRow = {
  matchId: string;
  playedAt: Date;
  opponent: string;
  myScore: number;
  theirScore: number;
  result: "win" | "loss" | "draw";
};

/** How long an accepted match waits for both players to press "ready". */
const LOBBY_MS = 10 * 60 * 1000;

/**
 * The player's finished friend matches, newest first, with the win/draw/loss record. With `opponentUsername`,
 * only the matches between these two. A match still being broadcast is left out so the score is not given away.
 */
export async function listHistory(userId: string, opponentUsername?: string) {
  const other = opponentUsername ? { username: opponentUsername } : { passwordHash: { not: BOT_PASSWORD_MARKER } };
  const rows = await prisma.match.findMany({
    where: {
      status: "PLAYED",
      winner: { not: null },
      AND: {
        OR: [
          { kickoffAt: { lte: new Date(Date.now() - REPLAY_TOTAL_MS) } },
          { kickoffAt: null, playedAt: { lte: new Date(Date.now() - LOBBY_MS) } },
        ],
      },
      OR: [{ homeUserId: userId, awayUser: other }, { awayUserId: userId, homeUser: other }],
    },
    orderBy: { playedAt: "desc" },
    select: {
      id: true, playedAt: true, homeUserId: true, homeScore: true, awayScore: true, winner: true,
      homeUser: { select: PERSON }, awayUser: { select: PERSON },
    },
  });
  const all: FinishedRow[] = rows.map((r) => {
    const side: Side = r.homeUserId === userId ? "home" : "away";
    const home = r.homeScore ?? 0;
    const away = r.awayScore ?? 0;
    return {
      matchId: r.id,
      playedAt: r.playedAt ?? new Date(0),
      opponent: (side === "home" ? r.awayUser : r.homeUser).displayName,
      myScore: side === "home" ? home : away,
      theirScore: side === "home" ? away : home,
      result: resultFor(side, r.winner),
    };
  });
  return { record: tally(all), matches: all.slice(0, 50) };
}

/** The friend match waiting for "ready" or being broadcast right now for this player, if any. */
export async function getLiveMatchId(userId: string): Promise<string | null> {
  const m = await prisma.match.findFirst({
    where: {
      status: "PLAYED",
      AND: {
        OR: [
          { kickoffAt: { gte: new Date(Date.now() - REPLAY_TOTAL_MS) } },
          { kickoffAt: null, playedAt: { gte: new Date(Date.now() - LOBBY_MS) } },
        ],
      },
      OR: [{ homeUserId: userId }, { awayUserId: userId }],
      awayUser: { passwordHash: { not: BOT_PASSWORD_MARKER } },
    },
    orderBy: { playedAt: "desc" },
    select: { id: true },
  });
  return m?.id ?? null;
}

export type MatchView = {
  /** Coins this match paid the viewer. */
  viewerCoins: number;
  /** The viewer's own bet on this match; `win` is what it pays (0 = lost). */
  viewerBet: { stake: number; win: number } | null;
  kits: Record<Side, string>;
  /** True when the player may jump to the result (test bot match). */
  skippable?: boolean;
  matchId: string;
  viewerSide: Side;
  /** Club logo of each side ("preset:<id>" or a small data: image). The test bot gets a preset crest. */
  logos: Record<Side, string | null>;
  /** The viewer's own reward code (see reward-logic.ts), or null. */
  viewerReward: string | null;
  /** False for a friend match after the viewer's rewarded matches of that day. */
  viewerRewarded: boolean;
  /** Rewarded friend matches used that day, this one included. null = no limit applies. */
  rewardsUsed: number | null;
  /** One of the players is the test bot: no rewards in those matches. */
  vsBot: boolean;
  lineups: Record<Side, MatchTeam>;
  events: MatchEvent[];
  stats: Record<Side, TeamStats>;
  score: { home: number; away: number };
  winner: Side | "draw";
  /** Set while a friend match is live: time since kickoff (negative = countdown). Same for both players. */
  liveMs?: number;
  /** Username of the other player (for the match chat); null against the bot. */
  opponent: string | null;
  chatStart: number | null;
  chatEnd: number | null;
};

/** A finished match, only for the two players who played it. Null for anyone else. */
export async function getMatchForUser(userId: string, matchId: string): Promise<MatchView | null> {
  const m = await prisma.match.findFirst({
    where: { id: matchId, status: "PLAYED", OR: [{ homeUserId: userId }, { awayUserId: userId }] },
    select: {
      homeUserId: true, homeScore: true, awayScore: true, winner: true, lineups: true, events: true, stats: true,
      homeReward: true, awayReward: true, kickoffAt: true, playedAt: true,
      bets: { where: { userId }, select: { pick: true, stake: true, odds: true } },
      homeUser: { select: { clubLogo: true, passwordHash: true, username: true, homeKit: true } },
      awayUser: { select: { clubLogo: true, passwordHash: true, username: true, awayKit: true } },
    },
  });
  if (!m || !m.lineups || !m.events || !m.stats) return null;
  const vsBot = m.homeUser.passwordHash === BOT_PASSWORD_MARKER || m.awayUser.passwordHash === BOT_PASSWORD_MARKER;
  const liveMs = m.kickoffAt ? Date.now() - m.kickoffAt.getTime() : REPLAY_TOTAL_MS;
  const side: Side = m.homeUserId === userId ? "home" : "away";
  const before = vsBot || !m.kickoffAt ? null : await playedBefore(prisma, userId, matchId, m.kickoffAt);
  const rewarded = before === null || isRewardedMatch(before);
  // A loss does not use up a rewarded match (GAME_DESIGN.md v1.16).
  const counts = m.winner === side || m.winner === "draw";
  const rewardsUsed = before === null ? null : Math.min(REWARDED_FRIEND_MATCHES_PER_DAY, before + (counts ? 1 : 0));
  const reward = /^COIN:(\d+)$/.exec((side === "home" ? m.homeReward : m.awayReward) ?? "");
  const goalBonus = !vsBot && rewarded ? ((side === "home" ? m.homeScore : m.awayScore) ?? 0) * 1000 : 0;
  const bet = m.bets[0];
  return {
    matchId,
    viewerCoins: Number(reward?.[1] ?? 0) + goalBonus,
    viewerBet: bet ? { stake: bet.stake, win: bet.pick === m.winner ? payoutFor(bet.stake, bet.odds) : 0 } : null,
    kits: matchKits(m.homeUser.homeKit, m.awayUser.awayKit),
    // The test bot match can still be skipped, as before.
    skippable: vsBot,
    liveMs: !vsBot && liveMs < REPLAY_TOTAL_MS ? liveMs : undefined,
    viewerSide: m.homeUserId === userId ? "home" : "away",
    viewerReward: m.homeUserId === userId ? m.homeReward : m.awayReward,
    viewerRewarded: rewarded,
    rewardsUsed,
    vsBot,
    chatStart: m.playedAt?.getTime() ?? m.kickoffAt?.getTime() ?? null,
    chatEnd: m.kickoffAt ? m.kickoffAt.getTime() + REPLAY_TOTAL_MS
      : m.playedAt ? m.playedAt.getTime() + LOBBY_MS : null,
    opponent: vsBot ? null : (m.homeUserId === userId ? m.awayUser : m.homeUser).username,
    logos: {
      home: m.homeUser.passwordHash === BOT_PASSWORD_MARKER ? "preset:kale" : m.homeUser.clubLogo,
      away: m.awayUser.passwordHash === BOT_PASSWORD_MARKER ? "preset:kale" : m.awayUser.clubLogo,
    },
    lineups: m.lineups as unknown as Record<Side, MatchTeam>,
    events: m.events as unknown as MatchEvent[],
    stats: m.stats as unknown as Record<Side, TeamStats>,
    score: { home: m.homeScore ?? 0, away: m.awayScore ?? 0 },
    winner: (m.winner === "home" || m.winner === "away" ? m.winner : "draw") as Side | "draw",
  };
}

export type Lobby = { chatStart: number; myReady: boolean; theirReady: boolean; /** ms until kickoff; null until both are ready */ startsIn: number | null; opponent: string; opponentName: string; me: LobbyClub; them: LobbyClub };
export type LobbyClub = { name: string; logo: string | null };

/** The "ready" room of an accepted friend match. Null when the match is not (or no longer) waiting or about to start. */
export async function getLobby(userId: string, matchId: string): Promise<Lobby | null> {
  const m = await prisma.match.findFirst({
    where: { id: matchId, status: "PLAYED", OR: [{ homeUserId: userId }, { awayUserId: userId }] },
    select: { homeUserId: true, homeReady: true, awayReady: true, kickoffAt: true, playedAt: true, homeUser: { select: LOBBY_PERSON }, awayUser: { select: LOBBY_PERSON } },
  });
  if (!m) return null;
  if (!m.playedAt || (!m.kickoffAt && m.playedAt.getTime() < Date.now() - LOBBY_MS)) return null;
  const home = m.homeUserId === userId;
  const other = home ? m.awayUser : m.homeUser;
  return {
    chatStart: m.playedAt.getTime(),
    myReady: home ? m.homeReady : m.awayReady,
    theirReady: home ? m.awayReady : m.homeReady,
    startsIn: m.kickoffAt ? m.kickoffAt.getTime() - Date.now() : null,
    opponent: other.username,
    opponentName: other.displayName,
    me: lobbyClub(home ? m.homeUser : m.awayUser),
    them: lobbyClub(other),
  };
}

/** Marks this player ready. When both are, the kickoff moment is set once. */
export async function setReady(userId: string, matchId: string): Promise<void> {
  await prisma.$transaction(async (tx) => {
    // The first update locks the match row, so two simultaneous clicks run one after the other.
    await tx.match.updateMany({ where: { id: matchId, homeUserId: userId, status: "PLAYED", kickoffAt: null }, data: { homeReady: true } });
    await tx.match.updateMany({ where: { id: matchId, awayUserId: userId, status: "PLAYED", kickoffAt: null }, data: { awayReady: true } });
    const started = await tx.match.updateMany({
      where: { id: matchId, homeReady: true, awayReady: true, kickoffAt: null },
      data: { kickoffAt: new Date(Date.now() + LIVE_LEAD_MS) },
    });
    if (started.count === 1) await playMatch(tx, matchId);
  }, { timeout: 15_000 });
}
