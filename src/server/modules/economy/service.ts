// Coin changes. Every change goes through applyCoinChange, inside a database transaction,
// and is written to the append-only ledger (ARCHITECTURE.md section 3). Server only.
import type { CoinTransactionType, Prisma } from "@prisma/client";

export type Tx = Prisma.TransactionClient;

/**
 * Locks the user's row until the transaction ends, so two requests of the same player
 * (two tabs, a double click) run one after the other instead of at the same time.
 */
export async function lockUser(tx: Tx, userId: string): Promise<void> {
  await tx.$queryRaw`SELECT "id" FROM "User" WHERE "id" = ${userId} FOR UPDATE`;
}

/**
 * Adds `delta` coins (negative = spend) and writes the ledger row.
 * A spend only succeeds if the balance covers it: the check and the change are one statement.
 * Returns the new balance, or null if the player does not have enough coins.
 */
export async function applyCoinChange(
  tx: Tx,
  userId: string,
  delta: number,
  type: CoinTransactionType,
  reference: string,
): Promise<number | null> {
  if (!Number.isInteger(delta) || delta === 0) throw new RangeError("Coin change must be a non-zero whole number");
  const res = await tx.user.updateMany({
    where: delta < 0 ? { id: userId, coins: { gte: -delta } } : { id: userId },
    data: { coins: { increment: delta } },
  });
  if (res.count !== 1) return null;
  const { coins } = await tx.user.findUniqueOrThrow({ where: { id: userId }, select: { coins: true } });
  await tx.coinTransaction.create({
    data: { userId, amount: delta, balanceAfter: coins, type, reference },
  });
  return coins;
}
