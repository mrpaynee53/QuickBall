// Daily task progress, counted from today's records (Turkey day), and the daily reward. Server only.
import { prisma } from "@/server/db/client";
import { lockUser } from "@/server/modules/economy/service";
import { BOT_PASSWORD_MARKER } from "@/server/modules/social/social-logic";
import { computeWeeklyTasks, turkeyWeekDayKeys, turkeyWeekStart, weeklyWindow } from "./weekly-logic";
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
export async function claimDailyReward(userId: string, now = new Date()): Promise<Result<{ pack: "GOLD"; packId: string }>> {
  return prisma.$transaction(
    async (tx): Promise<Result<{ pack: "GOLD"; packId: string }>> => {
      let packId: string;
      await lockUser(tx, userId);
      const tasks = await getDailyTasks(userId, now);
      if (!tasks.allDone) return fail("Ödül için beş görevin hepsini bitirmelisin.", 409);
      if (tasks.rewardClaimed) return fail("Bugünün ödülünü zaten aldın.", 409);
      try {
        packId = (await tx.unopenedPack.create({ data: { userId, pack: "GOLD", source: rewardSource(now) } })).id;
      } catch (e) {
        if ((e as { code?: string }).code === "P2002") return fail("Bugünün ödülünü zaten aldın.", 409);
        throw e;
      }
      return { ok: true, value: { pack: "GOLD", packId } };
    },
    { timeout: 15_000 },
  );
}

const weeklySource = (now: Date) => `weekly:${turkeyDayKey(turkeyWeekStart(now))}`;

export async function getWeeklyTasks(userId: string, now = new Date()) {
  const period = weeklyWindow(now);
  const mine = { OR: [{ homeUserId: userId }, { awayUserId: userId }] };
  const won = { OR: [{ homeUserId: userId, winner: "home" }, { awayUserId: userId, winner: "away" }] };
  const played = { status: "PLAYED" as const, winner: { not: null }, playedAt: period };
  const human = { passwordHash: { not: BOT_PASSWORD_MARKER } };
  const [matches, matchWins, friendMatches, campaign, campaignWins, dailyRewards, claimedRow] = await Promise.all([
    prisma.match.count({ where: { ...played, ...mine } }),
    prisma.match.count({ where: { ...played, ...won } }),
    prisma.match.count({ where: { ...played, ...mine, homeUser: human, awayUser: human } }),
    prisma.campaignMatch.count({ where: { userId, createdAt: period } }),
    prisma.campaignMatch.count({ where: { userId, result: "WIN", createdAt: period } }),
    // A day counts when its daily reward was taken.
    prisma.unopenedPack.count({ where: { userId, createdAt: period, source: { in: turkeyWeekDayKeys(now).map((d) => `daily:${d}`) } } }),
    prisma.unopenedPack.findFirst({ where: { userId, source: weeklySource(now) }, select: { id: true } }),
  ]);
  return {
    resetAt: period.lt.getTime(),
    ...computeWeeklyTasks({ played: matches + campaign, wins: matchWins + campaignWins, friendMatches, dailyRewards }),
    rewardClaimed: claimedRow !== null,
  };
}

/** 1 Special Pack once per week. The unique (player, source) key makes a second claim impossible. */
export async function claimWeeklyReward(userId: string, now = new Date()): Promise<Result<{ pack: "SPECIAL"; packId: string }>> {
  const tasks = await getWeeklyTasks(userId, now);
  if (!tasks.allDone) return fail("Ödül için dört haftalık görevin hepsini bitirmelisin.", 409);
  let packId: string;
  try {
    packId = (await prisma.unopenedPack.create({ data: { userId, pack: "SPECIAL", source: weeklySource(now) } })).id;
  } catch (e) {
    if ((e as { code?: string }).code === "P2002") return fail("Bu haftanın ödülünü zaten aldın.", 409);
    throw e;
  }
  return { ok: true, value: { pack: "SPECIAL", packId } };
}
