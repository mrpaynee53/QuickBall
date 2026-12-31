// Betting on friend matches. Server only. Bets close when the player presses "ready" or the match starts.
import { REPLAY_TOTAL_MS } from "@/components/matches/replay-logic";
import { prisma } from "@/server/db/client";
import { applyCoinChange, lockUser } from "@/server/modules/economy/service";
import { allowedPicks, payoutFor, type Pick } from "./bet-logic";

/** Same as the match lobby: an accepted match that nobody starts is dropped and its bets are returned. */
const LOBBY_MS = 10 * 60 * 1000;
const PERSON = { username: true, displayName: true } as const;
const MATCH = {
  homeUserId: true, awayUserId: true, homeReady: true, awayReady: true, kickoffAt: true, playedAt: true, winner: true,
  oddsHome: true, oddsDraw: true, oddsAway: true, homeUser: { select: PERSON }, awayUser: { select: PERSON },
} as const;

async function friendIds(userId: string): Promise<string[]> {
  const rows = await prisma.friendship.findMany({
    where: { status: "ACCEPTED", OR: [{ requesterId: userId }, { addresseeId: userId }] },
    select: { requesterId: true, addresseeId: true },
  });
  return rows.map((r) => (r.requesterId === userId ? r.addresseeId : r.requesterId));
}

/** Matches still open for betting (own and friends'), and the player's latest bets. */
export async function listBets(userId: string) {
  await settleBets(userId);
  return readBetPanel(userId);
}

/** Read-only first render. Settlement stays in the existing API. */
export async function readBetPanel(userId: string) {
  const people = [userId, ...(await friendIds(userId))];
  const [matches, mine] = await Promise.all([
    prisma.match.findMany({
      where: {
        status: "PLAYED", winner: null, kickoffAt: null, oddsHome: { not: null }, playedAt: { gte: new Date(Date.now() - LOBBY_MS) },
        OR: [{ homeUserId: { in: people } }, { awayUserId: { in: people } }],
      },
      select: { id: true, ...MATCH, bets: { where: { userId }, select: { pick: true, stake: true, odds: true } } },
    }),
    prisma.bet.findMany({
      where: { userId },
      orderBy: { createdAt: "desc" },
      take: 10,
      select: { id: true, pick: true, stake: true, odds: true, payout: true, settledAt: true, match: { select: MATCH } },
    }),
  ]);
  return {
    open: matches.map((m) => {
      const side = m.homeUserId === userId ? "home" : m.awayUserId === userId ? "away" : null;
      const ready = side === "home" ? m.homeReady : side === "away" ? m.awayReady : false;
      return {
        matchId: m.id,
        home: m.homeUser.displayName,
        away: m.awayUser.displayName,
        odds: { home: m.oddsHome!, draw: m.oddsDraw!, away: m.oddsAway! },
        picks: m.bets.length || ready ? [] : allowedPicks(side),
        myBet: m.bets[0] ?? null,
      };
    }),
    mine: mine.map((b) => ({
      id: b.id,
      title: `${b.match.homeUser.displayName} - ${b.match.awayUser.displayName}`,
      pick: b.pick,
      stake: b.stake,
      odds: b.odds,
      /** null until the broadcast is over. */
      payout: b.settledAt ? b.payout : null,
    })),
  };
}

export type BetList = Awaited<ReturnType<typeof listBets>>;

export async function placeBet(userId: string, matchId: string, pick: Pick, stake: number): Promise<{ ok: true } | { ok: false; error: string; status: number }> {
  const friends = new Set(await friendIds(userId));
  return prisma.$transaction(async (tx) => {
    await lockUser(tx, userId);
    // Lock the match row too, so the bet cannot slip in while the match is being started.
    await tx.$queryRaw`SELECT "id" FROM "Match" WHERE "id" = ${matchId} FOR UPDATE`;
    const m = await tx.match.findUnique({ where: { id: matchId }, select: { status: true, ...MATCH } });
    const side = m?.homeUserId === userId ? "home" : m?.awayUserId === userId ? "away" : null;
    if (!m || (!side && !friends.has(m.homeUserId) && !friends.has(m.awayUserId))) return { ok: false as const, error: "Maç bulunamadı.", status: 404 };
    const ready = side === "home" ? m.homeReady : side === "away" ? m.awayReady : false;
    const odds = pick === "home" ? m.oddsHome : pick === "draw" ? m.oddsDraw : m.oddsAway;
    if (m.status !== "PLAYED" || m.winner || m.kickoffAt || ready || !odds || (m.playedAt?.getTime() ?? 0) < Date.now() - LOBBY_MS) {
      return { ok: false as const, error: "Bu maç için bahis kapandı.", status: 409 };
    }
    if (!allowedPicks(side).includes(pick)) return { ok: false as const, error: "Kendi maçında yalnızca kendi galibiyetine oynayabilirsin.", status: 403 };
    if (await tx.bet.findUnique({ where: { matchId_userId: { matchId, userId } }, select: { id: true } })) {
      return { ok: false as const, error: "Bu maça zaten bahis yaptın.", status: 409 };
    }
    if ((await applyCoinChange(tx, userId, -stake, "BET_STAKE", `bet:${matchId}`)) === null) return { ok: false as const, error: "Coin yetersiz.", status: 409 };
    await tx.bet.create({ data: { matchId, userId, pick, stake, odds } });
    return { ok: true as const };
  });
}

/** Pays the player's finished bets (after the broadcast, so the balance does not give the result away). */
export async function settleBets(userId: string): Promise<void> {
  const due = await prisma.bet.findMany({
    where: {
      userId,
      settledAt: null,
      match: {
        OR: [
          { kickoffAt: { lte: new Date(Date.now() - REPLAY_TOTAL_MS) } },
          { winner: null, kickoffAt: null, playedAt: { lte: new Date(Date.now() - LOBBY_MS) } },
        ],
      },
    },
    select: { id: true, pick: true, stake: true, odds: true, match: { select: { winner: true } } },
  });
  for (const b of due) {
    const payout = !b.match.winner ? b.stake : b.match.winner === b.pick ? payoutFor(b.stake, b.odds) : 0;
    await prisma.$transaction(async (tx) => {
      await lockUser(tx, userId);
      // Only the first caller finds the bet unsettled, so it is paid once.
      const claimed = await tx.bet.updateMany({ where: { id: b.id, settledAt: null }, data: { settledAt: new Date(), payout } });
      if (claimed.count === 1 && payout > 0 && (await applyCoinChange(tx, userId, payout, "BET_PAYOUT", `bet:${b.id}`)) === null) {
        throw new Error("Bet payout failed");
      }
    });
  }
}
