// Daily task progress, counted from today's records (Turkey day), and the daily reward. Server only.
import { prisma } from "@/server/db/client";
import { lockUser } from "@/server/modules/economy/service";
import { computeDailyTasks, nextTurkeyReset, turkeyDayKey, turkeyDayStart } from "./tasks-logic";

type Fail = { ok: false; error: string; status: number };
export type Result<T> = { ok: true; value: T } | Fail;
const fail = (error: string, status: number): Fail => ({ ok: false, error, status });

const rewardSource = (now: Date) => `daily:${turkeyDayKey(now)}`;

export async function getDailyTasks(userId: string, now = new Date()) {
  const since = turkeyDayStart(now);
  const played = { status: "PLAYED" as const, winner: { not: null }, playedAt: { gte: since } };
  const [bulkClaims, hourlyClaims, cardSales, matchesPlayed, matchWins, claimedRow, campaignPlayed, campaignWins] = await Promise.all([
    prisma.claimEvent.count({ where: { userId, kind: "BULK", createdAt: { gte: since } } }),
    prisma.claimEvent.count({ where: { userId, kind: "HOURLY", createdAt: { gte: since } } }),
    // Every card sale (collection, bulk sale, claim or pack card) writes a CARD_SALE ledger row.
    prisma.coinTransaction.count({ where: { userId, type: "CARD_SALE", createdAt: { gte: since } } }),
    // Every finished match counts (friend matches and the owner's test bot matches), win or lose.
    prisma.match.count({ where: { ...played, OR: [{ homeUserId: userId }, { awayUserId: userId }] } }),
    prisma.match.count({ where: { ...played, OR: [{ homeUserId: userId, winner: "home" }, { awayUserId: userId, winner: "away" }] } }),
    prisma.unopenedPack.findFirst({ where: { userId, source: rewardSource(now) }, select: { id: true } }),
    // Campaign matches count like friend matches, replays of cleared levels too.
    prisma.campaignMatch.count({ where: { userId, createdAt: { gte: since } } }),
    prisma.campaignMatch.count({ where: { userId, result: "WIN", createdAt: { gte: since } } }),
  ]);
  return {
    ...computeDailyTasks({ bulkClaims, hourlyClaims, cardSales, matchesPlayed: matchesPlayed + campaignPlayed, matchWins: matchWins + campaignWins }, true),
    resetAt: nextTurkeyReset(now),
    /** Today's reward was already taken. */
    rewardClaimed: claimedRow !== null,
  };
}

/**
 * Gives today's reward (1 Gold Pack, as an unopened pack) once per Turkey day, and only when all five tasks are done.
 * The tasks are counted again here on the server; the unique (player, source) key makes a second claim impossible.
 */
export async function claimDailyReward(userId: string, now = new Date()): Promise<Result<{ pack: "GOLD" }>> {
  return prisma.$transaction(
    async (tx): Promise<Result<{ pack: "GOLD" }>> => {
      await lockUser(tx, userId);
      const tasks = await getDailyTasks(userId, now);
      if (!tasks.allDone) return fail("Ödül için beş görevin hepsini bitirmelisin.", 409);
      if (tasks.rewardClaimed) return fail("Bugünün ödülünü zaten aldın.", 409);
      try {
        await tx.unopenedPack.create({ data: { userId, pack: "GOLD", source: rewardSource(now) } });
      } catch (e) {
        if ((e as { code?: string }).code === "P2002") return fail("Bugünün ödülünü zaten aldın.", 409);
        throw e;
      }
      return { ok: true, value: { pack: "GOLD" } };
    },
    { timeout: 15_000 },
  );
}
