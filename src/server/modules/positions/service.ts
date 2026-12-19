// Position training: learn a new position for a card by paying coins. Server only.
// Coin change, ledger row and the new position are written in one transaction with the player's row locked.
import { prisma } from "@/server/db/client";
import { applyCoinChange, lockUser } from "@/server/modules/economy/service";
import type { Position } from "@/server/modules/squad/formations";
import { POSITION_TRAINING_PRICE, learnablePositions } from "./position-logic";

type Fail = { ok: false; error: string; status: number };
export type Result<T> = { ok: true; value: T } | Fail;
const fail = (error: string, status: number): Fail => ({ ok: false, error, status });

/** Learned positions per card id for this player, oldest first. Read only. */
export async function getLearnedPositions(userId: string, cardIds: string[]): Promise<Map<string, string[]>> {
  const map = new Map<string, string[]>();
  if (cardIds.length === 0) return map;
  const rows = await prisma.learnedPosition.findMany({
    where: { userId, cardId: { in: cardIds } },
    orderBy: { createdAt: "asc" },
    select: { cardId: true, position: true },
  });
  for (const r of rows) {
    const list = map.get(r.cardId) ?? [];
    list.push(r.position);
    map.set(r.cardId, list);
  }
  return map;
}

export async function learnPosition(userId: string, cardId: string, position: Position): Promise<Result<{ position: string; balance: number }>> {
  return prisma.$transaction(
    async (tx): Promise<Result<{ position: string; balance: number }>> => {
      await lockUser(tx, userId);
      const owned = await tx.userCard.findFirst({ where: { ownerId: userId, cardId }, select: { card: { select: { positions: true } } } });
      if (!owned) return fail("Bu karta sahip değilsin.", 404);

      const learned = (await tx.learnedPosition.findMany({ where: { userId, cardId }, select: { position: true } })).map((r) => r.position);
      if (learned.includes(position)) return fail("Bu pozisyonu zaten öğrendi.", 409);
      if (!learnablePositions(owned.card.positions, learned).includes(position)) return fail("Bu kart bu pozisyonu öğrenemez.", 400);

      const balance = await applyCoinChange(tx, userId, -POSITION_TRAINING_PRICE, "POSITION_TRAINING", `position:${cardId}:${position}`);
      if (balance === null) return fail("Yeterli coinin yok.", 402);
      await tx.learnedPosition.create({ data: { userId, cardId, position } });
      return { ok: true, value: { position, balance } };
    },
    { timeout: 15_000 },
  );
}
