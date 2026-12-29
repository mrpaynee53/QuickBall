// Campaign: overview and playing one level. Server only. Cooldown, unlock check, simulation, result
// and rewards happen in one transaction with the player's row locked, so two tabs cannot play twice.
import { upgraded } from "@/server/modules/upgrades/upgrade-logic";
import { matchKits } from "@/lib/kit";
import { randomInt, randomUUID } from "node:crypto";
import type { Prisma } from "@prisma/client";
import type { MatchEvent, MatchTeam, Side, TeamStats } from "@/engine/match";
import { withLearnedPositions } from "@/server/modules/positions/position-logic";
import { computeSideStats } from "./stats-logic";
import { prisma } from "@/server/db/client";
import { applyCoinChange, lockUser } from "@/server/modules/economy/service";
import { toCardViewData } from "@/components/cards/card-adapter";
import { simulateMatch } from "@/engine/match";
import { DEFAULT_FORMATION, SLOT_COUNT } from "@/server/modules/squad/formations";
import {
  CAMPAIGN_LEVELS, botBenchBonus, botMatchTeam, getBotBench, getBotTeam, isLevelUnlocked, levelCardRewardOvr, levelCoinReward,
  retryStatus, teamAverage, teamPower,
} from "./campaign-logic";
import { campaignProgress } from "./campaign-logic";
import { CHAPTER_SIZE, levelLabel, requirement } from "./prestige";
import { REPLAY_TOTAL_MS } from "@/components/matches/replay-logic";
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
  const highestCleared = campaignProgress(clears);
  const lastAttempt = new Map<number, Date | null>(attempts.map((a) => [a.level, a._max.createdAt]));
  return {
    highestCleared,
    levels: Array.from({ length: highestCleared >= CHAPTER_SIZE ? CAMPAIGN_LEVELS : CHAPTER_SIZE }, (_, i) => {
      const team = getBotTeam(i + 1);
      const retry = retryStatus(lastAttempt.get(team.level) ?? null, now);
      return {
        level: team.level,
        condition: requirement(team.level, [])?.label,
        name: team.name,
        emblem: team.emblem,
        average: teamAverage(team),
        power: teamPower(team),
        benchBonus: botBenchBonus(team.level),
        coins: levelCoinReward(team.level),
        cardOvr: levelCardRewardOvr(team.level),
        cleared: team.level <= highestCleared,
        unlocked: isLevelUnlocked(team.level, highestCleared),
        remainingMs: retry.ready ? 0 : retry.remainingMs,
      };
    }),
  };
}

/** One level for its team screen, with the card of every bot player. */
export async function getCampaignLevel(userId: string, level: number) {
  const { levels } = await getCampaignOverview(userId);
  const info = levels[level - 1];
  if (!info) return null;
  const starters = level > CHAPTER_SIZE ? await prisma.squadSlot.findMany({
    where: { squad: { userId }, slotIndex: { gte: 0, lt: 11 } },
    select: { userCard: { select: { upgrade: true, card: { select: CARD_SELECT } } } },
  }) : [];
  const entry = requirement(level, starters.map(({ userCard }) => upgraded(userCard.card, userCard.upgrade)));
  const players = getBotTeam(level).players;
  const bench = getBotBench(level);
  const cards = await prisma.card.findMany({ where: { id: { in: [...players, ...bench].map((p) => p[3]) } }, select: CARD_SELECT });
  const byId = new Map(cards.map((c) => [c.id, c]));
  const view = ([position, name, ovr, cardId]: (typeof players)[number]) => {
    const card = byId.get(cardId);
    return {
      position,
      card: toCardViewData(card ? { ...card, ovr } : { id: cardId, playerName: name, category: "GOLD", isHolo: false, ovr, positions: [position] }),
    };
  };
  return { ...info, entry, players: players.map(view), bench: bench.map(view) };
}

export async function playLevel(userId: string, level: number) {
  return prisma.$transaction(
    async (tx) => {
      await lockUser(tx, userId);
      const now = new Date();

      const clears = await tx.campaignClear.findMany({ where: { userId }, select: { level: true } });
      const highestCleared = campaignProgress(clears);
      if (!isLevelUnlocked(level, highestCleared)) return { ok: false as const, error: "Bu level henüz kilitli.", status: 403 };

      const last = await tx.campaignMatch.findFirst({ where: { userId, level }, orderBy: { createdAt: "desc" }, select: { createdAt: true } });
      if (!retryStatus(last?.createdAt ?? null, now).ready) {
        return { ok: false as const, error: "Bu leveli tekrar denemek için beklemelisin.", status: 429 };
      }

      const user = await tx.user.findUniqueOrThrow({ where: { id: userId }, select: { clubName: true } });
      const squad = await tx.squad.findUnique({
        where: { userId },
        select: { formation: true, slots: { select: { slotIndex: true, userCardId: true, userCard: { select: { upgrade: true, shirtNumber: true, card: { select: CARD_SELECT } } } } } },
      });
      const slots: SquadCopy[] = Array.from({ length: SLOT_COUNT }, () => null);
      // Trained positions count as real positions, exactly like on the Team page.
      const learnedRows = await tx.learnedPosition.findMany({ where: { userId }, orderBy: { createdAt: "asc" }, select: { cardId: true, position: true } });
      const learned = new Map<string, string[]>();
      for (const r of learnedRows) learned.set(r.cardId, [...(learned.get(r.cardId) ?? []), r.position]);
      const cardIds: Record<string, string> = {};
      for (const s of squad?.slots ?? []) {
        slots[s.slotIndex] = { userCardId: s.userCardId, card: withLearnedPositions(upgraded(s.userCard.card, s.userCard.upgrade), learned), number: s.userCard.shirtNumber };
        cardIds[s.userCardId] = s.userCard.card.id;
      }
      const mine = buildUserTeam(user.clubName ?? "Takımım", squad?.formation ?? DEFAULT_FORMATION, slots);
      if (!mine.ok) return { ok: false as const, error: mine.error, status: 409 };

      const entry = requirement(level, slots.slice(0, 11).flatMap(slot => slot ? [slot.card] : []));
      if (entry && !entry.met) {
        return { ok: false as const, error: `İlk 11 şartı karşılanmadı. ${entry.label} (${entry.count}/${entry.needed})`, status: 409 };
      }

      const bot = botMatchTeam(level);
      const seed = randomUUID();
      const match = simulateMatch({ seed, home: mine.team, away: bot });
      const result: "WIN" | "DRAW" | "LOSS" = match.winner === "home" ? "WIN" : match.winner === "away" ? "LOSS" : "DRAW";
      const lineups = { home: mine.team, away: bot, homeCards: cardIds };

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

      // Card records (appearances, goals, assists, cards), same as in friend matches.
      for (const d of computeSideStats(mine.team, cardIds, match.events, "home")) {
        const { cardId, ...add } = d;
        await tx.playerStat.upsert({
          where: { userId_cardId: { userId, cardId } },
          create: { userId, cardId, ...add },
          update: {
            matches: { increment: add.matches },
            goals: { increment: add.goals },
            assists: { increment: add.assists },
            yellowCards: { increment: add.yellowCards },
            redCards: { increment: add.redCards },
          },
        });
      }

      return { ok: true as const, value: { matchId: saved.id } };
    },
    { timeout: 20_000 },
  );
}

/** A stored campaign match in the shape the broadcast screen reads. Only for the player who played it. */
export async function getCampaignMatch(userId: string, matchId: string) {
  const m = await prisma.campaignMatch.findFirst({
    where: { id: matchId, userId },
    select: { level: true, result: true, userGoals: true, botGoals: true, lineups: true, events: true, stats: true, createdAt: true, user: { select: { clubLogo: true, homeKit: true } } },
  });
  if (!m) return null;
  const clear = await prisma.campaignClear.findFirst({ where: { userId, matchId }, select: { coins: true, rewardCardId: true } });
  const card = clear?.rewardCardId
    ? await prisma.card.findUnique({ where: { id: clear.rewardCardId }, select: { playerName: true, ovr: true } })
    : null;
  const note = clear
    ? `Ödül: ${clear.coins.toLocaleString("tr-TR")} coin${card ? ` ve ${card.playerName} (${card.ovr}) kartı` : ""}`
    : m.result === "WIN"
      ? "Bu level daha önce geçildi, ödül yok."
      : "Level geçilemedi. 1 saat sonra tekrar deneyebilirsin.";
  const liveMs = Date.now() - m.createdAt.getTime();
  // The next bot is offered only when it is open (this level has been won at least once).
  const cleared = await prisma.campaignClear.findFirst({ where: { userId, level: m.level }, select: { level: true } });
  return {
    // Still on air: the replay continues from the current moment instead of starting again.
    liveMs,
    matchId,
    nextHref: cleared && m.level < CAMPAIGN_LEVELS ? `/matches/level/${m.level + 1}` : null,
    skippable: true,
    viewerCoins: clear?.coins ?? 0,
    viewerBet: null,
    kits: matchKits(m.user.homeKit, null),
    viewerSide: "home" as Side,
    viewerReward: null,
    vsBot: true,
    outcomeNote: `${levelLabel(m.level)} · ${note}`,
    // Replays retain the opponent that actually played, even after a roster change.
    awayEmblem: m.level > CHAPTER_SIZE && m.level < CAMPAIGN_LEVELS
      ? (m.lineups as unknown as Record<Side, MatchTeam>).away.name
      : getBotTeam(m.level).emblem,
    logos: { home: m.user.clubLogo, away: null },
    lineups: m.lineups as unknown as Record<Side, MatchTeam>,
    events: m.events as unknown as MatchEvent[],
    stats: m.stats as unknown as Record<Side, TeamStats>,
    score: { home: m.userGoals, away: m.botGoals },
    winner: (m.result === "WIN" ? "home" : m.result === "LOSS" ? "away" : "draw") as Side | "draw",
  };
}

/** The campaign match still being broadcast for this player, if any (the broadcast starts when the match is created). */
export async function getLiveCampaignMatchId(userId: string): Promise<string | null> {
  const m = await prisma.campaignMatch.findFirst({
    where: { userId, createdAt: { gt: new Date(Date.now() - REPLAY_TOTAL_MS) } },
    orderBy: { createdAt: "desc" },
    select: { id: true },
  });
  return m?.id ?? null;
}

export type CampaignOverview = Awaited<ReturnType<typeof getCampaignOverview>>;
