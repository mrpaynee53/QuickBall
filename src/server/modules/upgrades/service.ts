// Upgrading ONE owned copy. Coins, ledger row and the new rating are written in one transaction. Server only.
import { prisma } from "@/server/db/client";
import { applyCoinChange, lockUser } from "@/server/modules/economy/service";
import { MAX_UPGRADE, upgradePrice } from "./upgrade-logic";

export async function getUpgradeCopies(userId: string, cardId: string) {
  const rows = await prisma.userCard.findMany({
    where: { ownerId: userId, cardId },
    orderBy: [{ upgrade: "desc" }, { acquiredAt: "asc" }],
    select: { id: true, upgrade: true, squadSlot: { select: { id: true } }, card: { select: { ovr: true } } },
  });
  return rows.map((r) => ({
    id: r.id,
    ovr: r.card.ovr + r.upgrade,
    upgrade: r.upgrade,
    inSquad: r.squadSlot !== null,
    options: Array.from({ length: MAX_UPGRADE }, (_, i) => i + 1).flatMap((add) => {
      const price = upgradePrice(r.card.ovr, r.upgrade, add);
      return price === null ? [] : [{ add, price, ovr: r.card.ovr + r.upgrade + add }];
    }),
  }));
}

export async function upgradeCopy(userId: string, userCardId: string, add: number) {
  return prisma.$transaction(
    async (tx) => {
      await lockUser(tx, userId);
      const copy = await tx.userCard.findFirst({ where: { id: userCardId, ownerId: userId }, select: { upgrade: true, card: { select: { ovr: true } } } });
      if (!copy) return { ok: false as const, error: "Bu karta sahip değilsin.", status: 404 };
      const price = upgradePrice(copy.card.ovr, copy.upgrade, add);
      if (price === null) return { ok: false as const, error: "Bu kart bu kadar yükseltilemez.", status: 400 };
      const balance = await applyCoinChange(tx, userId, -price, "CARD_UPGRADE", `usercard:${userCardId}`);
      if (balance === null) return { ok: false as const, error: "Yeterli coinin yok.", status: 402 };
      await tx.userCard.update({ where: { id: userCardId }, data: { upgrade: copy.upgrade + add } });
      return { ok: true as const, value: { balance } };
    },
    { timeout: 15_000 },
  );
}
