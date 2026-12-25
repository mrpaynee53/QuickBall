// "Show result" vote of a live friend match: it ends early only when BOTH players ask. Server only.
import { REPLAY_TOTAL_MS } from "@/components/matches/replay-logic";
import { prisma } from "@/server/db/client";

const mine = (userId: string, matchId: string) => ({ id: matchId, OR: [{ homeUserId: userId }, { awayUserId: userId }] });

export async function skipState(userId: string, matchId: string) {
  const m = await prisma.match.findFirst({ where: mine(userId, matchId), select: { homeUserId: true, homeSkip: true, awaySkip: true } });
  if (!m) return null;
  const home = m.homeUserId === userId;
  return { mine: home ? m.homeSkip : m.awaySkip, theirs: home ? m.awaySkip : m.homeSkip, done: m.homeSkip && m.awaySkip };
}

export async function voteSkip(userId: string, matchId: string): Promise<void> {
  // Only while the broadcast is running.
  const live = { status: "PLAYED" as const, kickoffAt: { lte: new Date(), gt: new Date(Date.now() - REPLAY_TOTAL_MS) } };
  await prisma.match.updateMany({ where: { id: matchId, homeUserId: userId, ...live }, data: { homeSkip: true } });
  await prisma.match.updateMany({ where: { id: matchId, awayUserId: userId, ...live }, data: { awaySkip: true } });
  // Moving the kickoff back ends the broadcast everywhere: bets are settled and the history shows the match.
  await prisma.match.updateMany({
    where: { id: matchId, homeSkip: true, awaySkip: true, ...live },
    data: { kickoffAt: new Date(Date.now() - REPLAY_TOTAL_MS) },
  });
}
