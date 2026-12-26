// Selling one owned copy of a card to the system (GAME_DESIGN.md section 9). Server only.
import { prisma } from "@/server/db/client";
import { applyCoinChange, lockUser } from "@/server/modules/economy/service";
import { cardSellValue } from "@/server/modules/economy/economy-logic";

type Result<T> = { ok: true; value: T } | { ok: false; error: string; status: number };

/** Deletes ONE copy of the card from the player's collection and pays 85% of its value. */
export async function sellOwnedCard(userId: string, cardId: string): Promise<Result<{ payout: number; balance: number }>> {
  return prisma.$transaction(
    async (tx): Promise<Result<{ payout: number; balance: number }>> => {
      await lockUser(tx, userId);
      // Prefer a copy that is not in the squad; only sell the squad copy when no other copy is left.
      const select = { id: true, upgrade: true, card: { select: { ovr: true } } } as const;
      const copy =
        (await tx.userCard.findFirst({ where: { ownerId: userId, cardId, squadSlot: null }, orderBy: [{ upgrade: "asc" }, { acquiredAt: "asc" }], select })) ??
        (await tx.userCard.findFirst({ where: { ownerId: userId, cardId }, orderBy: [{ upgrade: "asc" }, { acquiredAt: "asc" }], select }));
      if (!copy) return { ok: false, error: "Bu karta sahip değilsin.", status: 404 };

      // Delete first: if the copy is already gone, nothing is paid.
      const removed = await tx.userCard.deleteMany({ where: { id: copy.id, ownerId: userId } });
      if (removed.count !== 1) return { ok: false, error: "Bu kart zaten satılmış.", status: 409 };

      const payout = cardSellValue(copy.card.ovr + copy.upgrade);
      const balance = await applyCoinChange(tx, userId, payout, "CARD_SALE", `usercard:${copy.id}`);
      if (balance === null) return { ok: false, error: "Satış yapılamadı.", status: 500 };
      return { ok: true, value: { payout, balance } };
    },
    { timeout: 15_000 },
  );
}
