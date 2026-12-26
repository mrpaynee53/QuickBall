// Selling many copies to the system in one transaction. Server only.
import { prisma } from "@/server/db/client";
import { applyCoinChange, lockUser } from "@/server/modules/economy/service";
import { planBulkSell } from "./bulk-sell-logic";

export type BulkSellInput = {
  mode: "selected" | "duplicates";
  cardIds: string[];
  /** null = only count. A number = sell, but only if count and payout still match what was shown. */
  expected: { count: number; payout: number } | null;
};

export async function bulkSell(userId: string, input: BulkSellInput) {
  return prisma.$transaction(
    async (tx) => {
      await lockUser(tx, userId);
      const rows = await tx.userCard.findMany({
        where: { ownerId: userId, ...(input.mode === "selected" ? { cardId: { in: input.cardIds } } : {}) },
        orderBy: [{ upgrade: "desc" }, { acquiredAt: "asc" }, { id: "asc" }],
        select: { id: true, cardId: true, upgrade: true, card: { select: { ovr: true } }, squadSlot: { select: { id: true } } },
      });
      // Copies in the squad go first (stable sort keeps oldest-first inside each group), so "sell duplicates"
      // keeps the squad copy of a card and sells the spare ones.
      rows.sort((a, b) => Number(b.squadSlot !== null) - Number(a.squadSlot !== null));
      const plan = planBulkSell(
        rows.map((r) => ({ id: r.id, cardId: r.cardId, ovr: r.card.ovr + r.upgrade })),
        input.mode,
        input.cardIds,
      );
      const summary = { count: plan.ids.length, payout: plan.payout };
      const { expected } = input;
      if (!expected) return { ok: true as const, value: summary };
      if (!summary.count || expected.count !== summary.count || expected.payout !== summary.payout) {
        return { ok: false as const, error: "Koleksiyon değişti, tekrar dene.", status: 409 };
      }
      const removed = await tx.userCard.deleteMany({ where: { id: { in: plan.ids }, ownerId: userId } });
      // Throwing rolls the whole transaction back.
      if (removed.count !== summary.count) throw new Error("Bulk sell: copy count changed");
      const balance = await applyCoinChange(tx, userId, summary.payout, "CARD_SALE", `bulk:${plan.ids[0]}`);
      if (balance === null) throw new Error("Bulk sell: coin change failed");
      return { ok: true as const, value: summary };
    },
    { timeout: 20_000 },
  );
}
