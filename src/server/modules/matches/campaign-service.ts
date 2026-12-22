// Campaign: overview and playing one level. Server only. Cooldown, unlock check, simulation, result
// and rewards happen in one transaction with the player's row locked, so two tabs cannot play twice.
import { randomInt, randomUUID } from "node:crypto";
import type { Prisma } from "@prisma/client";
import { prisma } from "@/server/db/client";
import { applyCoinChange, lockUser } from "@/server/modules/economy/service";
import { toCardViewData } from "@/components/cards/card-adapter";
import { simulateMatch } from "@/engine/match";
import { DEFAULT_FORMATION, SLOT_COUNT } from "@/server/modules/squad/formations";
import {
  CAMPAIGN_RETRY_COOLDOWN_MS, botMatchTeam, getBotTeam, isLevelUnlocked, levelCardRewardOvr, levelCoinReward,
  retryStatus, teamAverage,
} from "./campaign-logic";
import { BOT_TEAMS } from "./bot-teams";
import { commentary } from "./commentary";
import { buildUserTeam, type SquadCopy } from "./user-team";

const CARD_SELECT = {
  id: true, playerName: true, category: true, isHolo: true, ovr: true,
  positions: true, country: true, club: true, league: true, imageUrl: true,
} as const;

export async function getCampaignOverview(userId: string, now = new Date()) {
  const [clears, attempts] = await Promise.all([
    prisma.campaignClear.findMany({ where: { userId }, select: { level: true } }),
    prisma.campaignMatch.groupBy({ by: ["level"], where: { userId }, _max: { createdAt: true } }),
  ]);
  const highestCleared = Math.max(0, ...clears.map((c) => c.level));
  const lastAttempt = new Map<number, Date | null>(attempts.map((a) => [a.level, a._max.createdAt]));
  return {
    highestCleared,
    levels: BOT_TEAMS.map((team) => {
      const retry = retryStatus(lastAttempt.get(team.level) ?? null, now);
      return {
        level: team.level,
        name: team.name,
        emblem: team.emblem,
        average: teamAverage(team),
        players: team.players.map(([position, name, ovr]) => ({ position, name, ovr })),
        coins: levelCoinReward(team.level),
        cardOvr: levelCardRewardOvr(team.level),
        cleared: team.level <= highestCleared,
        unlocked: isLevelUnlocked(team.level, highestCleared),
        remainingMs: retry.ready ? 0 : retry.remainingMs,
      };
    }),
  };
}

export async function playLevel(userId: string, level: number) {
  return prisma.$transaction(
    async (tx) => {
      await lockUser(tx, userId);
      const now = new Date();

      const clears = await tx.campaignClear.findMany({ where: { userId }, select: { level: true } });
      const highestCleared = Math.max(0, ...clears.map((c) => c.level));
      if (!isLevelUnlocked(level, highestCleared)) return { ok: false as const, error: "Bu level henüz kilitli.", status: 403 };

      const last = await tx.campaignMatch.findFirst({ where: { userId, level }, orderBy: { createdAt: "desc" }, select: { createdAt: true } });
      if (!retryStatus(last?.createdAt ?? null, now).ready) {
        return { ok: false as const, error: "Bu leveli tekrar denemek için beklemelisin.", status: 429 };
      }

      const user = await tx.user.findUniqueOrThrow({ where: { id: userId }, select: { clubName: true } });
      const squad = await tx.squad.findUnique({
        where: { userId },
        select: { formation: true, slots: { select: { slotIndex: true, userCardId: true, userCard: { select: { card: { select: CARD_SELECT } } } } } },
      });
      const slots: SquadCopy[] = Array.from({ length: SLOT_COUNT }, () => null);
      for (const s of squad?.slots ?? []) slots[s.slotIndex] = { userCardId: s.userCardId, card: s.userCard.card };
      const mine = buildUserTeam(user.clubName ?? "Takımım", squad?.formation ?? DEFAULT_FORMATION, slots);
      if (!mine.ok) return { ok: false as const, error: mine.error, status: 409 };

      const bot = botMatchTeam(level);
      const seed = randomUUID();
      const match = simulateMatch({ seed, home: mine.team, away: bot });
      const result: "WIN" | "DRAW" | "LOSS" = match.winner === "home" ? "WIN" : match.winner === "away" ? "LOSS" : "DRAW";
      const lineup = (t: typeof bot) => [...t.starters, ...t.bench].map((p) => ({ id: p.id, name: p.name, position: p.position, rating: p.rating }));
      const lineups = { home: lineup(mine.team), away: lineup(bot) };

      const saved = await tx.campaignMatch.create({
        data: {
          userId, level, seed, result,
          userGoals: match.score.home,
          botGoals: match.score.away,
          events: match.events as unknown as Prisma.InputJsonValue,
          stats: match.stats as unknown as Prisma.InputJsonValue,
          lineups: lineups as unknown as Prisma.InputJsonValue,
          createdAt: now,
        },
        select: { id: true },
      });

      // Rewards are paid only for the first win of a level. @@unique(userId, level) guards it in the database too.
      let reward: { coins: number; card: ReturnType<typeof toCardViewData> | null } | null = null;
      if (result === "WIN" && level > highestCleared) {
        const coins = levelCoinReward(level);
        let cardId: string | null = null;
        let card: ReturnType<typeof toCardViewData> | null = null;
        const ovr = levelCardRewardOvr(level);
        if (ovr !== null) {
          const pool = await tx.card.findMany({ where: { ovr }, select: { id: true } });
          if (pool.length === 0) throw new Error(`Campaign: no card with OVR ${ovr}`); // rolls everything back
          cardId = pool[randomInt(pool.length)].id;
          await tx.userCard.create({ data: { ownerId: userId, cardId }, select: { id: true } });
          card = toCardViewData(await tx.card.findUniqueOrThrow({ where: { id: cardId }, select: CARD_SELECT }));
        }
        await tx.campaignClear.create({ data: { userId, level, matchId: saved.id, coins, rewardCardId: cardId } });
        const balance = await applyCoinChange(tx, userId, coins, "CAMPAIGN_REWARD", `campaign:${level}`);
        if (balance === null) throw new Error("Campaign: coin reward failed");
        reward = { coins, card };
      }

      const names = new Map([...lineups.home, ...lineups.away].map((p) => [p.id, p.name]));
      return {
        ok: true as const,
        value: {
          level,
          result,
          score: match.score,
          opponent: getBotTeam(level).name,
          chemistry: mine.chemistry,
          stats: match.stats,
          lines: commentary(match.events, names),
          reward,
          retryMs: CAMPAIGN_RETRY_COOLDOWN_MS,
        },
      };
    },
    { timeout: 20_000 },
  );
}

export type CampaignOverview = Awaited<ReturnType<typeof getCampaignOverview>>;
export type PlayOutcome = Extract<Awaited<ReturnType<typeof playLevel>>, { ok: true }>["value"];
