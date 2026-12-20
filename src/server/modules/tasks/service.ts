// Daily task progress, counted from today's records (Turkey day). Read only. Server only.
import { prisma } from "@/server/db/client";
import { computeDailyTasks, nextTurkeyReset, turkeyDayStart } from "./tasks-logic";

export async function getDailyTasks(userId: string, now = new Date()) {
  const since = turkeyDayStart(now);
  const played = { status: "PLAYED" as const, playedAt: { gte: since } };
  const [bulkClaims, hourlyClaims, cardSales, matchesPlayed, matchWins] = await Promise.all([
    prisma.claimEvent.count({ where: { userId, kind: "BULK", createdAt: { gte: since } } }),
    prisma.claimEvent.count({ where: { userId, kind: "HOURLY", createdAt: { gte: since } } }),
    // Every card sale (collection, bulk sale, claim or pack card) writes a CARD_SALE ledger row.
    prisma.coinTransaction.count({ where: { userId, type: "CARD_SALE", createdAt: { gte: since } } }),
    // Every finished match counts (friend matches and the owner's test bot matches), win or lose.
    prisma.match.count({ where: { ...played, OR: [{ homeUserId: userId }, { awayUserId: userId }] } }),
    prisma.match.count({ where: { ...played, OR: [{ homeUserId: userId, winner: "home" }, { awayUserId: userId, winner: "away" }] } }),
  ]);
  return {
    ...computeDailyTasks({ bulkClaims, hourlyClaims, cardSales, matchesPlayed, matchWins }, true),
    resetAt: nextTurkeyReset(now),
  };
}
