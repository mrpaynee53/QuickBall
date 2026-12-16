// Squad reading and editing. Server only. Every edit runs in one transaction with the player's row
// locked (the same lock the sell and claim services use), so a sale and a squad change never overlap.
import { prisma } from "@/server/db/client";
import { lockUser, type Tx } from "@/server/modules/economy/service";
import { DEFAULT_FORMATION, SLOT_COUNT, getFormation } from "./formations";
import { isValidSquad, placeCard, removeCard, swapSlots, type EditResult, type SquadState, type TeamAction } from "./squad-logic";

type Fail = { ok: false; error: string; status: number };
export type Result<T> = { ok: true; value: T } | Fail;

const CARD_SELECT = {
  id: true, playerName: true, category: true, isHolo: true, ovr: true,
  positions: true, country: true, club: true, league: true, imageUrl: true,
} as const;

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
      slots: { select: { slotIndex: true, userCardId: true, userCard: { select: { card: { select: CARD_SELECT } } } } },
    },
  });
  const slots: ({ userCardId: string; card: NonNullable<typeof squad>["slots"][number]["userCard"]["card"] } | null)[] =
    Array.from({ length: SLOT_COUNT }, () => null);
  for (const s of squad?.slots ?? []) slots[s.slotIndex] = { userCardId: s.userCardId, card: s.userCard.card };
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

      const rows = await tx.squadSlot.findMany({ where: { squadId: squad.id }, select: { slotIndex: true, userCardId: true, cardId: true } });
      const state: SquadState = Array.from({ length: SLOT_COUNT }, () => null);
      for (const r of rows) state[r.slotIndex] = { userCardId: r.userCardId, cardId: r.cardId };

      let edit: EditResult;
      if (action.action === "place") {
        // The copy must belong to this player; the client's word is never trusted.
        const owned = await tx.userCard.findFirst({ where: { id: action.userCardId, ownerId: userId }, select: { id: true, cardId: true } });
        if (!owned) return { ok: false, error: "Bu karta sahip değilsin.", status: 404 };
        edit = placeCard(state, action.slotIndex, { userCardId: owned.id, cardId: owned.cardId });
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
