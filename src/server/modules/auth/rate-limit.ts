import { prisma } from "@/server/db/client";

/**
 * Fixed-window counter stored in the database (works across serverless instances).
 * Returns true if the attempt is allowed, false if the limit is exceeded.
 * Under heavy concurrency a few extra attempts may slip through; that is acceptable for throttling.
 */
export async function consumeRateLimit(key: string, max: number, windowMs: number): Promise<boolean> {
  const now = new Date();
  return prisma.$transaction(async (tx) => {
    const row = await tx.rateLimit.findUnique({ where: { key } });
    if (!row || now.getTime() - row.windowStart.getTime() >= windowMs) {
      await tx.rateLimit.upsert({
        where: { key },
        create: { key, count: 1, windowStart: now },
        update: { count: 1, windowStart: now },
      });
      return true;
    }
    if (row.count >= max) return false;
    await tx.rateLimit.update({ where: { key }, data: { count: { increment: 1 } } });
    return true;
  });
}

export async function resetRateLimit(key: string): Promise<void> {
  await prisma.rateLimit.deleteMany({ where: { key } });
}
