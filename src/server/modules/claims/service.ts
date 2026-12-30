// Hourly and Bulk Claim (GAME_DESIGN.md section 3, v1.7). Server only.
// The cooldown check, the card draw, the new UserCard rows and the ClaimEvent row all happen in one
// transaction with the player's row locked, so a double click or two tabs give exactly one claim.
// Cards go straight into the collection; "Sat" afterwards uses the normal sell service.
import { randomInt } from "node:crypto";
import type { QuickballCardData } from "@/components/cards/card-types";
import { toCardViewData } from "@/server/modules/cards/card-attributes";
import { prisma } from "@/server/db/client";
import { lockUser } from "@/server/modules/economy/service";
import { CLAIM_CONFIG, getClaimStatus, pickClaimCardIds, type ClaimKind, type ClaimStatus } from "./claim-rules";

type Fail = { ok: false; error: string; status: number; remainingMs?: number };
export type Result<T> = { ok: true; value: T } | Fail;

const DB_KIND = { hourly: "HOURLY", bulk: "BULK" } as const;

const CARD_SELECT = {
  id: true, playerName: true, category: true, isHolo: true, ovr: true,
  positions: true, country: true, club: true, league: true, imageUrl: true,
} as const;

/** Claim status for both kinds (used by the Dashboard). Read only. */
export async function getClaimStatuses(userId: string, now = new Date()): Promise<Record<ClaimKind, ClaimStatus>> {
  const [hourly, bulk] = await Promise.all(
    (["hourly", "bulk"] as const).map((kind) =>
      prisma.claimEvent.findFirst({
        where: { userId, kind: DB_KIND[kind] },
        orderBy: { createdAt: "desc" },
        select: { createdAt: true },
      }),
    ),
  );
  return {
    hourly: getClaimStatus("hourly", hourly?.createdAt ?? null, now),
    bulk: getClaimStatus("bulk", bulk?.createdAt ?? null, now),
  };
}

export async function claimCards(userId: string, kind: ClaimKind) {
  const { cardCount } = CLAIM_CONFIG[kind];
  return prisma.$transaction(
    async (tx): Promise<Result<{ cards: { userCardId: string; view: QuickballCardData; cardId: string; ovr: number }[] }>> => {
      await lockUser(tx, userId);

      const last = await tx.claimEvent.findFirst({
        where: { userId, kind: DB_KIND[kind] },
        orderBy: { createdAt: "desc" },
        select: { createdAt: true },
      });
      const status = getClaimStatus(kind, last?.createdAt ?? null, new Date());
      if (!status.ready) {
        return { ok: false, error: "Claim henüz hazır değil.", status: 429, remainingMs: status.remainingMs };
      }

      const pool = await tx.card.findMany({ select: { id: true } }); // v1.7: all cards
      if (pool.length === 0) return { ok: false, error: "Kart havuzu boş.", status: 500 };
      const pickedIds = pickClaimCardIds(pool.map((c) => c.id), cardCount, randomInt);

      const created: { userCardId: string; cardId: string }[] = [];
      for (const cardId of pickedIds) {
        const row = await tx.userCard.create({ data: { ownerId: userId, cardId }, select: { id: true } });
        created.push({ userCardId: row.id, cardId });
      }
      await tx.claimEvent.create({ data: { userId, kind: DB_KIND[kind], cardCount } });

      const cards = await loadCards(tx, [...new Set(pickedIds)]);
      const byId = new Map(cards.map((c) => [c.id, c]));
      return {
        ok: true,
        value: {
          cards: created.map(({ userCardId, cardId }) => {
            const card = byId.get(cardId)!;
            return { userCardId, cardId, ovr: card.ovr, view: toCardViewData(card) };
          }),
        },
      };
    },
    { timeout: 15_000 },
  );
}

function loadCards(tx: Pick<typeof prisma, "card">, ids: string[]) {
  return tx.card.findMany({ where: { id: { in: ids } }, select: CARD_SELECT });
}
