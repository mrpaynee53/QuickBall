// Squad reading and editing. Server only. Every edit runs in one transaction with the player's row
// locked (the same lock the sell and claim services use), so a sale and a squad change never overlap.
import { upgraded, sortByUpgradedOvr } from "@/server/modules/upgrades/upgrade-logic";
import { prisma } from "@/server/db/client";
import { lockUser, type Tx } from "@/server/modules/economy/service";
import { DEFAULT_FORMATION, SLOT_COUNT, STARTER_COUNT, BENCH_COUNT, getFormation } from "./formations";
import { PICKER_PAGE_SIZE, type PickerQuery } from "./copies-query";
import { isValidSquad, placeCard, playerKey, removeCard, swapSlots, type EditResult, type SquadState, type TeamAction } from "./squad-logic";

type Fail = { ok: false; error: string; status: number };
export type Result<T> = { ok: true; value: T } | Fail;

const CARD_SELECT = {
  id: true, playerName: true, category: true, isHolo: true, ovr: true,
  positions: true, country: true, club: true, league: true, imageUrl: true,
} as const;

const PLAYER_SELECT = { normName: true, country: true } as const;

async function ensureSquad(tx: Pick<Tx, "squad">, userId: string) {
  return tx.squad.upsert({
    where: { userId },
    create: { userId, formation: DEFAULT_FORMATION },
    update: {},
    select: { id: true, formation: true },
  });
}

/** The squad with the card data of every filled slot (for the Team page). Read only. */
export async function getSquad(userId: string) {
  const squad = await prisma.squad.findUnique({
    where: { userId },
    select: {
      formation: true,
      slots: { select: { slotIndex: true, userCardId: true, userCard: { select: { upgrade: true, shirtNumber: true, card: { select: CARD_SELECT } } } } },
    },
  });
  const slots: ({ userCardId: string; card: NonNullable<typeof squad>["slots"][number]["userCard"]["card"]; number: number | null } | null)[] =
    Array.from({ length: SLOT_COUNT }, () => null);
  for (const s of squad?.slots ?? []) slots[s.slotIndex] = { userCardId: s.userCardId, card: upgraded(s.userCard.card, s.userCard.upgrade), number: s.userCard.shirtNumber };
  return { formation: squad?.formation ?? DEFAULT_FORMATION, slots };
}

export async function editSquad(userId: string, action: TeamAction): Promise<Result<{ formation: string }>> {
  return prisma.$transaction(
    async (tx): Promise<Result<{ formation: string }>> => {
      await lockUser(tx, userId);
      const squad = await ensureSquad(tx, userId);

      if (action.action === "formation") {
        const formation = getFormation(action.formation);
        if (!formation) return { ok: false, error: "Bilinmeyen formasyon.", status: 400 };
        await tx.squad.update({ where: { id: squad.id }, data: { formation: formation.id } });
        return { ok: true, value: { formation: formation.id } };
      }

      const rows = await tx.squadSlot.findMany({
        where: { squadId: squad.id },
        select: { slotIndex: true, userCardId: true, cardId: true, userCard: { select: { card: { select: PLAYER_SELECT } } } },
      });
      const state: SquadState = Array.from({ length: SLOT_COUNT }, () => null);
      for (const r of rows) {
        const c = r.userCard.card;
        state[r.slotIndex] = { userCardId: r.userCardId, cardId: r.cardId, playerKey: playerKey(c.normName, c.country) };
      }

      if (action.action === "number") {
        const target = state[action.slotIndex];
        if (!target) return { ok: false, error: "Bu yuvada oyuncu yok.", status: 404 };
        // One number per squad: whoever had it goes back to the default.
        if (action.number !== null) {
          const others = state.flatMap((s) => (s && s.userCardId !== target.userCardId ? [s.userCardId] : []));
          await tx.userCard.updateMany({ where: { id: { in: others }, ownerId: userId, shirtNumber: action.number }, data: { shirtNumber: null } });
        }
        await tx.userCard.updateMany({ where: { id: target.userCardId, ownerId: userId }, data: { shirtNumber: action.number } });
        return { ok: true, value: { formation: squad.formation } };
      }

      let edit: EditResult;
      if (action.action === "place") {
        // The copy must belong to this player; the client's word is never trusted.
        const owned = await tx.userCard.findFirst({
          where: { id: action.userCardId, ownerId: userId },
          select: { id: true, cardId: true, card: { select: PLAYER_SELECT } },
        });
        if (!owned) return { ok: false, error: "Bu karta sahip değilsin.", status: 404 };
        edit = placeCard(state, action.slotIndex, {
          userCardId: owned.id,
          cardId: owned.cardId,
          playerKey: playerKey(owned.card.normName, owned.card.country),
        });
      } else if (action.action === "autobench") {
        // The bench becomes the highest rated owned footballers who are not in the starting 11.
        const starters = state.slice(0, STARTER_COUNT);
        const taken = new Set(starters.flatMap((s) => (s?.playerKey ? [s.playerKey] : [])));
        const owned = sortByUpgradedOvr(
          await tx.card.findMany({
            where: { owners: { some: { ownerId: userId } } },
            select: { ...PLAYER_SELECT, id: true, ovr: true, playerName: true, owners: { where: { ownerId: userId }, select: { upgrade: true } } },
          }),
        );
        const picked: { cardId: string; playerKey: string }[] = [];
        for (const c of owned) {
          if (picked.length === BENCH_COUNT) break;
          const key = playerKey(c.normName, c.country);
          if (taken.has(key)) continue;
          taken.add(key);
          picked.push({ cardId: c.id, playerKey: key });
        }
        const bench: SquadState = Array.from({ length: BENCH_COUNT }, () => null);
        for (const [i, p] of picked.entries()) {
          const copy = await tx.userCard.findFirst({
            where: { ownerId: userId, cardId: p.cardId },
            orderBy: [{ upgrade: "desc" }, { acquiredAt: "asc" }],
            select: { id: true },
          });
          if (copy) bench[i] = { userCardId: copy.id, ...p };
        }
        edit = { ok: true, state: [...starters, ...bench] };
      } else if (action.action === "remove") {
        edit = removeCard(state, action.slotIndex);
      } else {
        edit = swapSlots(state, action.a, action.b);
      }
      if (!edit.ok) return edit;
      if (!isValidSquad(edit.state)) return { ok: false, error: "Geçersiz takım.", status: 409 };

      // At most 16 rows: clear and rewrite, so unique keys never clash halfway.
      await tx.squadSlot.deleteMany({ where: { squadId: squad.id } });
      const data = edit.state.flatMap((s, slotIndex) => (s ? [{ squadId: squad.id, slotIndex, userCardId: s.userCardId, cardId: s.cardId }] : []));
      if (data.length > 0) await tx.squadSlot.createMany({ data });
      return { ok: true, value: { formation: squad.formation } };
    },
    { timeout: 15_000 },
  );
}

/**
 * One page of the distinct cards the player owns (for the Team page card picker). Each card comes with one of
 * the player's copies (the oldest) and whether that card is already in the squad. Read only.
 */
export async function listPickerCards(userId: string, f: PickerQuery) {
  const squad = await prisma.squad.findUnique({ where: { userId }, select: { slots: { select: { cardId: true } } } });
  const inSquad = new Set((squad?.slots ?? []).map((s) => s.cardId));
  const where = {
    owners: { some: { ownerId: userId } },
    ...(f.q ? { normName: { contains: f.q } } : {}),
    ...(f.position ? { positions: { has: f.position } } : {}),
  };
  const total = await prisma.card.count({ where });
  const pageCount = Math.max(1, Math.ceil(total / PICKER_PAGE_SIZE));
  const page = Math.min(f.page, pageCount);
  const all = await prisma.card.findMany({
    where,
    select: { id: true, ovr: true, playerName: true, owners: { where: { ownerId: userId }, select: { upgrade: true } } },
  });
  const ids = sortByUpgradedOvr(all).slice((page - 1) * PICKER_PAGE_SIZE, page * PICKER_PAGE_SIZE).map((c) => c.id);
  const found = await prisma.card.findMany({
    where: { id: { in: ids } },
    select: {
      ...CARD_SELECT,
      owners: { where: { ownerId: userId }, orderBy: [{ upgrade: "desc" }, { acquiredAt: "asc" }], take: 1, select: { id: true, upgrade: true } },
    },
  });
  const rows = ids.flatMap((id) => found.filter((c) => c.id === id));
  const items = rows.flatMap(({ owners, ...card }) =>
    owners[0] ? [{ userCardId: owners[0].id, inSquad: inSquad.has(card.id), card: upgraded(card, owners[0].upgrade) }] : [],
  );
  return { items, total, page, pageCount };
}
