// TEMPORARY test tool, see dev-grant-logic.ts. Server only.
import { randomInt } from "node:crypto";
import { prisma } from "@/server/db/client";
import { GRANT_POOLS, pickWithReplacement, type GrantPool } from "./dev-grant-logic";

/** Creates `count` UserCard rows for `ownerId`, drawn from the pool with equal probability per card. */
export async function grantRandomCards(ownerId: string, pool: GrantPool, count: number): Promise<number> {
  const rows = await prisma.card.findMany({
    where: { category: { in: [...GRANT_POOLS[pool]] } },
    select: { id: true },
  });
  if (rows.length === 0) return 0;
  const ids = pickWithReplacement(rows.map((r: { id: string }) => r.id), count, (max) => randomInt(max));
  const res = await prisma.userCard.createMany({ data: ids.map((cardId) => ({ ownerId, cardId })) });
  return res.count;
}
