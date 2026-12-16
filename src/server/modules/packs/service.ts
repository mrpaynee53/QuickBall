// Pack buying and the Keep / Sell decision. Server only. All coin and card changes happen inside
// one database transaction with the player's row locked (ARCHITECTURE.md section 3).
import { randomInt, randomUUID } from "node:crypto";
import { prisma } from "@/server/db/client";
import { applyCoinChange, lockUser } from "@/server/modules/economy/service";
import { cardSellValue } from "@/server/modules/economy/economy-logic";
import { PACKS, type PackTypeValue } from "./pack-logic";

type Fail = { ok: false; error: string; status: number };
export type Result<T> = { ok: true; value: T } | Fail;

const CARD_SELECT = {
  id: true, playerName: true, category: true, isHolo: true, ovr: true,
  positions: true, country: true, club: true, league: true, imageUrl: true,
} as const;

const OPENING_SELECT = {
  id: true, pack: true, price: true, status: true, sellPayout: true,
  card: { select: CARD_SELECT },
} as const;

/** The card the player must still Keep or Sell, if any. */
export async function getPendingOpening(userId: string) {
  return prisma.packOpening.findFirst({
    where: { userId, status: "PENDING" },
    orderBy: { createdAt: "desc" },
    select: OPENING_SELECT,
  });
}

/**
 * Buys a pack and draws its card. Every card in the pack's pool has the same probability.
 * The card is NOT added to the collection yet: it waits as a PENDING opening until Keep or Sell.
 */
export async function buyPack(userId: string, pack: PackTypeValue, idempotencyKey: string) {
  const def = PACKS[pack];
  return prisma.$transaction(
    async (tx): Promise<Result<{ opening: NonNullable<Awaited<ReturnType<typeof getPendingOpening>>>; balance: number }>> => {
      await lockUser(tx, userId);

      // Same click sent twice: give back the same opening, do not buy again.
      const repeat = await tx.packOpening.findUnique({
        where: { userId_idempotencyKey: { userId, idempotencyKey } },
        select: OPENING_SELECT,
      });
      if (repeat) {
        const me = await tx.user.findUniqueOrThrow({ where: { id: userId }, select: { coins: true } });
        return { ok: true, value: { opening: repeat, balance: me.coins } };
      }

      const pending = await tx.packOpening.findFirst({ where: { userId, status: "PENDING" }, select: { id: true } });
      if (pending) return { ok: false, error: "Önce açtığın kartı karara bağla: Tut ya da Sat.", status: 409 };

      const pool = await tx.card.findMany({ where: { category: { in: [...def.categories] } }, select: { id: true } });
      if (pool.length === 0) return { ok: false, error: "Bu paketin kart havuzu boş.", status: 500 };
      const cardId = pool[randomInt(pool.length)].id;

      const openingId = randomUUID();
      const balance = await applyCoinChange(tx, userId, -def.price, "PACK_PURCHASE", `opening:${openingId}`);
      if (balance === null) return { ok: false, error: "Yeterli coinin yok.", status: 402 };

      const opening = await tx.packOpening.create({
        data: { id: openingId, userId, pack, cardId, price: def.price, idempotencyKey },
        select: OPENING_SELECT,
      });
      return { ok: true, value: { opening, balance } };
    },
    { timeout: 15_000 },
  );
}

/** Keep: the card becomes a UserCard of the player. Sell: the player gets 85% of its value instead. */
export async function resolveOpening(userId: string, openingId: string, action: "keep" | "sell") {
  return prisma.$transaction(
    async (tx): Promise<Result<{ status: "KEPT" | "SOLD"; payout: number; balance: number }>> => {
      await lockUser(tx, userId);
      const opening = await tx.packOpening.findFirst({
        where: { id: openingId, userId },
        select: { id: true, status: true, cardId: true, sellPayout: true, card: { select: { ovr: true } } },
      });
      if (!opening) return { ok: false, error: "Kart bulunamadı.", status: 404 };

      const me = await tx.user.findUniqueOrThrow({ where: { id: userId }, select: { coins: true } });
      const wanted = action === "keep" ? "KEPT" : "SOLD";
      if (opening.status !== "PENDING") {
        // Repeated click with the same choice: same answer. A different choice is refused.
        if (opening.status === wanted) {
          return { ok: true, value: { status: wanted, payout: opening.sellPayout ?? 0, balance: me.coins } };
        }
        return { ok: false, error: "Bu kart için karar zaten verildi.", status: 409 };
      }

      if (action === "keep") {
        const owned = await tx.userCard.create({ data: { ownerId: userId, cardId: opening.cardId }, select: { id: true } });
        await tx.packOpening.update({
          where: { id: opening.id },
          data: { status: "KEPT", userCardId: owned.id, resolvedAt: new Date() },
        });
        return { ok: true, value: { status: "KEPT", payout: 0, balance: me.coins } };
      }

      const payout = cardSellValue(opening.card.ovr);
      const balance = await applyCoinChange(tx, userId, payout, "CARD_SALE", `opening:${opening.id}`);
      if (balance === null) return { ok: false, error: "Satış yapılamadı.", status: 500 };
      await tx.packOpening.update({
        where: { id: opening.id },
        data: { status: "SOLD", sellPayout: payout, resolvedAt: new Date() },
      });
      return { ok: true, value: { status: "SOLD", payout, balance } };
    },
    { timeout: 15_000 },
  );
}
