// FUT Draft: every offer, pick, match and reward is decided here, on the server, inside one
// transaction with the player's row locked.
import { randomInt, randomUUID } from "node:crypto";
import type { Prisma } from "@prisma/client";
import { toCardViewData } from "@/components/cards/card-adapter";
import { simulateMatch, type MatchEvent, type MatchTeam, type Side, type TeamStats } from "@/engine/match";
import { matchKits } from "@/lib/kit";
import { prisma } from "@/server/db/client";
import { POOL_BY_CATEGORY, CARD_CATEGORIES } from "@/server/modules/cards/cards-csv";
import { applyCoinChange, lockUser, type Tx } from "@/server/modules/economy/service";
import { botMatchTeam, getBotTeam } from "@/server/modules/matches/campaign-logic";
import { buildUserTeam } from "@/server/modules/matches/user-team";
import { FORMATIONS, SLOT_COUNT, formationLayout, getFormation } from "@/server/modules/squad/formations";
import {
  DRAFT_COINS, DRAFT_ENTRY, DRAFT_MIN_OVR, DRAFT_OPPONENTS, DRAFT_OPTIONS, DRAFT_ROUNDS,
  cooldownLeft, sample, shootout, DRAFT_STAND_INS, draftFits, draftPositions,
  DRAFT_SQUAD_SIZE, arrangeBench, benchPosition,
} from "./draft-logic";

const CARD_SELECT = {
  id: true, playerName: true, normName: true, category: true, isHolo: true, ovr: true,
  positions: true, country: true, club: true, league: true, imageUrl: true,
} as const;
const PREMIUM = CARD_CATEGORIES.filter((c) => POOL_BY_CATEGORY[c] !== "STANDARD");

type Fail = { ok: false; error: string; status: number };
type Result = { ok: true; value: { matchId?: string } } | Fail;
const fail = (error: string, status = 409): Fail => ({ ok: false, error, status });
const done: Result = { ok: true, value: {} };

const latestRun = (db: Tx, userId: string) => db.draftRun.findFirst({ where: { userId }, orderBy: { createdAt: "desc" } });
const picksOf = (run: { picks: Prisma.JsonValue }) => run.picks as (string | null)[];
/** The captain is picked first and fills his own slot; after him the slots are filled in order. */
const nextSlot = (picks: (string | null)[]) => picks.findIndex((p) => p === null);
/** The open slot. Runs started before the board screen filled slots in order and have no openSlot stored. */
const openSlotOf = (run: { openSlot: number | null; options: string[]; picks: Prisma.JsonValue }) => {
  const picks = picksOf(run);
  return run.openSlot ?? (run.options.length > 0 && picks.some((p) => p !== null) ? nextSlot(picks) : null);
};
const startersOf = (formationId: string) => formationLayout(getFormation(formationId)!).map((l) => l.position as string);
const slotPosition = (formationId: string, slot: number): string => startersOf(formationId)[slot] ?? benchPosition(slot);

/** Once every place is filled, the best non-starters are moved to the bench. Runs started with
 * 16 places have no reserves and are left as they are. */
async function arranged(tx: Tx, picks: (string | null)[], captainSlot: number | null) {
  if (picks.length !== DRAFT_SQUAD_SIZE || picks.includes(null)) return { picks, captainSlot };
  const rows = await tx.card.findMany({ where: { id: { in: picks as string[] } }, select: { id: true, ovr: true } });
  const ovr = new Map(rows.map((c) => [c.id, c.ovr]));
  return arrangeBench(picks, captainSlot, (id) => ovr.get(id) ?? 0);
}

/** Five cards for the captain (slot = null) or for one squad slot. A footballer appears only once. */
async function makeOptions(tx: Tx, formationId: string, picks: (string | null)[], slot: number | null): Promise<string[]> {
  const starters = startersOf(formationId);
  const taken = await tx.card.findMany({ where: { id: { in: picks.filter((p): p is string => p !== null) } }, select: { normName: true } });
  const where: Prisma.CardWhereInput = { ovr: { gte: DRAFT_MIN_OVR }, normName: { notIn: taken.map((c) => c.normName) } };
  if (slot === null) {
    where.category = { in: PREMIUM };
    where.positions = { hasSome: starters.flatMap((p) => [p, ...(DRAFT_STAND_INS[p] ?? [])]) };
  } else {
    const position = slotPosition(formationId, slot);
    where.positions = { hasSome: [position, ...(DRAFT_STAND_INS[position] ?? [])] };
  }
  const pool = await tx.card.findMany({ where, select: { id: true, normName: true }, orderBy: { id: "asc" } });
  const out: string[] = [];
  const names = new Set<string>();
  for (const c of sample(pool, pool.length > 60 ? 60 : pool.length, (n) => randomInt(n))) {
    if (out.length === DRAFT_OPTIONS) break;
    if (names.has(c.normName)) continue;
    names.add(c.normName);
    out.push(c.id);
  }
  return out;
}

export async function startDraft(userId: string): Promise<Result> {
  return prisma.$transaction(async (tx): Promise<Result> => {
    await lockUser(tx, userId);
    const last = await latestRun(tx, userId);
    if (last && last.status !== "CLAIMED") return fail("Önce mevcut draft'ı bitir.");
    if (cooldownLeft(last?.endedAt ?? null, new Date()) > 0) return fail("Yeni draft için biraz beklemelisin.", 429);
    const run = await tx.draftRun.create({
      data: {
        userId,
        status: "FORMATION",
        formations: sample(FORMATIONS, 5, (n) => randomInt(n)).map((f) => f.id),
        picks: Array.from({ length: DRAFT_SQUAD_SIZE }, () => null),
        options: [],
      },
    });
    if ((await applyCoinChange(tx, userId, -DRAFT_ENTRY, "DRAFT_ENTRY", `draft:${run.id}`)) === null) {
      throw new NotEnoughCoins(); // rolls the run back
    }
    return done;
  }).catch((e): Result => {
    if (e instanceof NotEnoughCoins) return fail("Yeterli coinin yok.");
    throw e;
  });
}
class NotEnoughCoins extends Error {}

export async function chooseFormation(userId: string, formationId: string): Promise<Result> {
  return prisma.$transaction(async (tx): Promise<Result> => {
    await lockUser(tx, userId);
    const run = await latestRun(tx, userId);
    if (!run || run.status !== "FORMATION" || !run.formations.includes(formationId)) return fail("Geçersiz seçim.");
    const options = await makeOptions(tx, formationId, picksOf(run), null);
    await tx.draftRun.update({ where: { id: run.id }, data: { formation: formationId, status: "PICKING", options } });
    return done;
  }, { timeout: 15_000 });
}

/** Opens one empty place. Once open it must be filled, so an offer cannot be re-rolled. */
export async function openSlot(userId: string, value: string): Promise<Result> {
  const slot = Number(value);
  return prisma.$transaction(async (tx): Promise<Result> => {
    await lockUser(tx, userId);
    const run = await latestRun(tx, userId);
    if (!run || run.status !== "PICKING" || !run.formation || picksOf(run).every((p) => p === null)) return fail("Önce kaptanını seç.");
    if (!Number.isInteger(slot) || slot < 0 || slot >= picksOf(run).length || picksOf(run)[slot] !== null) return fail("Geçersiz seçim.");
    const open = openSlotOf(run);
    if (open !== null) return open === slot ? done : fail("Önce açık olan 5 karttan birini seç.");
    const options = await makeOptions(tx, run.formation, picksOf(run), slot);
    await tx.draftRun.update({ where: { id: run.id }, data: { options, openSlot: slot } });
    return done;
  }, { timeout: 15_000 });
}

export async function pickCard(userId: string, cardId: string): Promise<Result> {
  return prisma.$transaction(async (tx): Promise<Result> => {
    await lockUser(tx, userId);
    const run = await latestRun(tx, userId);
    // Only a card of the current offer is accepted, so a double click cannot fill two slots.
    if (!run || run.status !== "PICKING" || !run.formation || !run.options.includes(cardId)) return fail("Geçersiz seçim.");
    const picks = [...picksOf(run)];
    const captain = picks.every((p) => p === null);
    let slot = openSlotOf(run);
    if (captain) {
      const card = await tx.card.findUniqueOrThrow({ where: { id: cardId }, select: { positions: true } });
      slot = Math.max(0, startersOf(run.formation).findIndex((p) => draftFits(card.positions, p)));
    }
    if (slot === null || picks[slot] !== null) return fail("Geçersiz seçim.");
    picks[slot] = cardId;
    const squad = await arranged(tx, picks, captain ? slot : run.captainSlot);
    await tx.draftRun.update({
      where: { id: run.id },
      data: { ...squad, options: [], openSlot: null, status: picks.includes(null) ? "PICKING" : "PLAYING" },
    });
    return done;
  });
}

/** Moves or swaps squad places, only before the first match. */
export async function swapSlots(userId: string, value: string): Promise<Result> {
  const [a, b] = value.split(",").map(Number);
  const valid = (n: number) => Number.isInteger(n) && n >= 0 && n < DRAFT_SQUAD_SIZE;
  if (!valid(a) || !valid(b) || a === b) return fail("Geçersiz istek.", 400);
  return prisma.$transaction(async (tx): Promise<Result> => {
    await lockUser(tx, userId);
    const run = await latestRun(tx, userId);
    if (!run || !["PICKING", "PLAYING"].includes(run.status) || run.wins > 0 || openSlotOf(run) !== null || run.options.length > 0) {
      return fail("Şu an yer değiştiremezsin.");
    }
    if ((await tx.draftMatch.count({ where: { runId: run.id } })) > 0) return fail("Turnuva başladı, kadro kilitli.");
    const picks = [...picksOf(run)];
    if (a >= picks.length || b >= picks.length) return fail("Geçersiz istek.", 400);
    [picks[a], picks[b]] = [picks[b], picks[a]];
    const captainSlot = run.captainSlot === a ? b : run.captainSlot === b ? a : run.captainSlot;
    await tx.draftRun.update({ where: { id: run.id }, data: await arranged(tx, picks, captainSlot) });
    return done;
  });
}

async function cardsById(db: Tx, ids: string[]) {
  const rows = await db.card.findMany({ where: { id: { in: ids } }, select: CARD_SELECT });
  return new Map(rows.map((c) => [c.id, c]));
}

type MatchData = {
  lineups: Record<Side, MatchTeam>;
  events: MatchEvent[];
  stats: Record<Side, TeamStats>;
  score: Record<Side, number>;
  penalties: Record<Side, number> | null;
  won: boolean;
  emblem: string;
};

export async function playRound(userId: string): Promise<Result> {
  return prisma.$transaction(async (tx): Promise<Result> => {
    await lockUser(tx, userId);
    const run = await latestRun(tx, userId);
    if (!run || run.status !== "PLAYING" || !run.formation) return fail("Oynanacak draft maçı yok.");
    // Only the starters and the substitutes go to the match; reserves are left out.
    const picks = (await arranged(tx, picksOf(run), run.captainSlot)).picks.slice(0, SLOT_COUNT);
    const cards = await cardsById(tx, picks.filter((p): p is string => p !== null));
    const user = await tx.user.findUniqueOrThrow({ where: { id: userId }, select: { clubName: true } });
    const squad = picks.map((id, i) => {
      if (!id) return null;
      const card = cards.get(id)!;
      return { userCardId: id, card: { ...card, learned: draftPositions(card.positions, startersOf(run.formation!)[i] ?? null) } };
    });
    const mine = buildUserTeam(user.clubName ?? "Takımım", run.formation, squad);
    if (!mine.ok) return fail(mine.error);

    const level = 31 + randomInt(20); // only for the bot's name, emblem and player names
    const base = botMatchTeam(level);
    const rating = DRAFT_OPPONENTS[run.wins];
    const bot: MatchTeam = { name: base.name, starters: base.starters.map((p) => ({ ...p, rating })), bench: [] };

    const seed = randomUUID();
    const match = simulateMatch({ seed, home: mine.team, away: bot });
    const penalties = match.winner === "draw" ? shootout((n) => randomInt(n)) : null;
    const won = penalties ? penalties.home > penalties.away : match.winner === "home";
    const data: MatchData = {
      lineups: { home: mine.team, away: bot }, events: match.events, stats: match.stats,
      score: match.score, penalties, won, emblem: getBotTeam(level).emblem,
    };
    const saved = await tx.draftMatch.create({
      data: { runId: run.id, round: run.wins + 1, seed, data: data as unknown as Prisma.InputJsonValue },
      select: { id: true },
    });
    const wins = run.wins + (won ? 1 : 0);
    const over = !won || wins === DRAFT_ROUNDS;
    await tx.draftRun.update({
      where: { id: run.id },
      data: { wins, ...(over ? { status: wins === 0 ? "CLAIMED" : "ENDED", endedAt: new Date() } : {}) },
    });
    return { ok: true, value: { matchId: saved.id } };
  }, { timeout: 20_000 });
}

export async function claimDraft(userId: string): Promise<Result> {
  return prisma.$transaction(async (tx): Promise<Result> => {
    await lockUser(tx, userId);
    const run = await latestRun(tx, userId);
    if (!run || run.status !== "ENDED") return fail("Alınacak ödül yok.");
    const coins = DRAFT_COINS[run.wins];
    if (coins > 0 && (await applyCoinChange(tx, userId, coins, "DRAFT_REWARD", `draft:${run.id}`)) === null) {
      throw new Error("Draft reward could not be paid");
    }
    if (run.wins === DRAFT_ROUNDS) await tx.unopenedPack.create({ data: { userId, pack: "GOLD", source: `draft:${run.id}` } });
    await tx.draftRun.update({ where: { id: run.id }, data: { status: "CLAIMED" } });
    return done;
  });
}

export async function getDraftState(userId: string) {
  const run = await prisma.draftRun.findFirst({
    where: { userId },
    orderBy: { createdAt: "desc" },
    include: { matches: { orderBy: { round: "asc" }, select: { id: true, round: true } } },
  });
  const active = run && run.status !== "CLAIMED" ? run : null;
  if (!active) return { run: null, waitMs: cooldownLeft(run?.endedAt ?? null, new Date()), lastMatchId: run?.matches.at(-1)?.id ?? null };

  const picks = picksOf(active);
  const cards = await cardsById(prisma, [...picks.filter((p): p is string => p !== null), ...active.options]);
  const formation = getFormation(active.formation);
  const layout = formation ? formationLayout(formation) : [];
  const view = (id: string | null) => (id && cards.has(id) ? toCardViewData(cards.get(id)!) : null);
  const captain = picks.every((p) => p === null);
  return {
    run: {
      status: active.status,
      wins: active.wins,
      formations: active.formations,
      formation: active.formation,
      openSlot: active.status === "PICKING" ? openSlotOf(active) : null,
      captain,
      captainSlot: active.captainSlot,
      canSwap: ["PICKING", "PLAYING"].includes(active.status) && active.wins === 0 && active.matches.length === 0 && active.options.length === 0,
      picked: picks.filter(Boolean).length,
      options: active.options.flatMap((id) => view(id) ?? []),
      squad: picks.map((id, index) => ({
        index,
        position: layout[index]?.position ?? null,
        x: layout[index]?.x ?? 0,
        y: layout[index]?.y ?? 0,
        label: layout[index]?.position ?? benchPosition(index),
        card: view(id),
      })),
    },
    waitMs: 0,
    lastMatchId: active.matches.at(-1)?.id ?? null,
  };
}
export type DraftState = Awaited<ReturnType<typeof getDraftState>>;

export async function getDraftMatch(userId: string, matchId: string) {
  const m = await prisma.draftMatch.findFirst({
    where: { id: matchId, run: { userId } },
    select: { round: true, data: true, createdAt: true, run: { select: { user: { select: { clubLogo: true, homeKit: true } } } } },
  });
  if (!m) return null;
  const d = m.data as unknown as MatchData;
  const pens = d.penalties ? ` Penaltılar: ${d.penalties.home}-${d.penalties.away}.` : "";
  return {
    liveMs: Date.now() - m.createdAt.getTime(),
    matchId,
    skippable: true,
    viewerCoins: 0,
    viewerBet: null,
    kits: matchKits(m.run.user.homeKit, null),
    viewerSide: "home" as Side,
    viewerReward: null,
    vsBot: true,
    outcomeNote: `Draft ${m.round}. maç.${pens}`,
    awayEmblem: d.emblem,
    logos: { home: m.run.user.clubLogo, away: null },
    lineups: d.lineups,
    events: d.events,
    stats: d.stats,
    score: d.score,
    winner: (d.won ? "home" : "away") as Side,
  };
}
