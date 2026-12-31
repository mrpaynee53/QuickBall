import { NextResponse } from "next/server";
import { RATE_LIMITS } from "@/lib/config";
import { prisma } from "@/server/db/client";
import { getCurrentUser } from "@/server/modules/auth/current-user";
import { consumeRateLimit } from "@/server/modules/auth/rate-limit";
import { giftRows } from "@/server/modules/packs/new-year";
import { jsonError, rejectCrossOrigin } from "@/server/http";

export async function POST(request: Request) {
  const blocked = rejectCrossOrigin(request);
  if (blocked) return blocked;
  const user = await getCurrentUser();
  if (!user) return jsonError("Giriş yapmalısın.", 401);
  const rl = RATE_LIMITS.economyUser;
  if (!(await consumeRateLimit(`economy:${user.id}`, rl.max, rl.windowMs))) {
    return jsonError("Lütfen biraz sonra tekrar dene.", 429);
  }
  const data = giftRows(user.id, Date.now());
  if (!data.length) return jsonError("Hediye yalnızca 1 Ocak 2027’de alınabilir.", 409);

  // One atomic insert. The unique (userId, source) survives opening the pack.
  const result = await prisma.unopenedPack.createMany({ data, skipDuplicates: true });
  return NextResponse.json({ added: result.count });
}
