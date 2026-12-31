import { GIFT_SOURCE } from "./new-year";
// Unopened packs (match rewards): list them and open one. Server only.
// Opening draws a card from the pack's pool exactly like a bought pack (equal probability per card) and leaves it as a
// PENDING opening: Keep or Sell, same as always. The pack is marked opened in the same transaction, so it opens once.
import { randomInt } from "node:crypto";
import { prisma } from "@/server/db/client";
import { lockUser } from "@/server/modules/economy/service";
import { PACKS } from "./pack-logic";

type Fail = { ok: false; error: string; status: number };
export type Result<T> = { ok: true; value: T } | Fail;
const fail = (error: string, status: number): Fail => ({ ok: false, error, status });

export type OwnedPackRow = { id: string; name: string; from: string };

export async function listUnopenedPacks(userId: string): Promise<OwnedPackRow[]> {
  const rows = await prisma.unopenedPack.findMany({
    where: { userId, openedAt: null },
    orderBy: { createdAt: "asc" },
    select: { id: true, pack: true, source: true },
  });
  return rows.map((r) => ({ id: r.id, name: PACKS[r.pack].name, from: r.source.startsWith(GIFT_SOURCE) ? "2027 Yılbaşı Hediyesi" : r.source.startsWith("daily:") ? "Günlük görev ödülü" : r.source.startsWith("draft:") ? "Draft ödülü" : "Maç ödülü" }));
}

export async function openOwnedPack(userId: string, packId: string): Promise<Result<{ openingId: string }>> {
  return prisma.$transaction(
    async (tx): Promise<Result<{ openingId: string }>> => {
      await lockUser(tx, userId);
      const pending = await tx.packOpening.findFirst({ where: { userId, status: "PENDING" }, select: { id: true } });
      if (pending) return fail("Önce açtığın kartı karara bağla: Tut ya da Sat.", 409);

      const owned = await tx.unopenedPack.findFirst({ where: { id: packId, userId, openedAt: null }, select: { pack: true } });
      if (!owned) return fail("Paket bulunamadı.", 404);
      const pool = await tx.card.findMany({ where: { category: { in: [...PACKS[owned.pack].categories] } }, select: { id: true } });
      if (pool.length === 0) return fail("Bu paketin kart havuzu boş.", 500);

      const claimed = await tx.unopenedPack.updateMany({ where: { id: packId, userId, openedAt: null }, data: { openedAt: new Date() } });
      if (claimed.count !== 1) return fail("Paket bulunamadı.", 404);

      const cardId = pool[randomInt(pool.length)].id;
      const opening = await tx.packOpening.create({
        data: { userId, pack: owned.pack, cardId, price: 0, idempotencyKey: `owned:${packId}` },
        select: { id: true },
      });
      return { ok: true, value: { openingId: opening.id } };
    },
    { timeout: 15_000 },
  );
}
