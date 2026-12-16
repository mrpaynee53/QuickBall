import { NextResponse } from "next/server";
import { RATE_LIMITS } from "@/lib/config";
import { getCurrentUser } from "@/server/modules/auth/current-user";
import { consumeRateLimit } from "@/server/modules/auth/rate-limit";
import { parseIdempotencyKey, parsePackType } from "@/server/modules/packs/pack-logic";
import { buyPack } from "@/server/modules/packs/service";
import { jsonError, readJsonObject, rejectCrossOrigin } from "@/server/http";

export async function POST(request: Request) {
  const blocked = rejectCrossOrigin(request);
  if (blocked) return blocked;
  const user = await getCurrentUser();
  if (!user) return jsonError("Giriş yapmalısın.", 401);
  const rl = RATE_LIMITS.economyUser;
  if (!(await consumeRateLimit(`economy:${user.id}`, rl.max, rl.windowMs))) {
    return jsonError("Çok fazla deneme yapıldı. Lütfen biraz sonra tekrar dene.", 429);
  }

  const body = await readJsonObject(request);
  const pack = parsePackType(body?.pack);
  const key = parseIdempotencyKey(body?.key);
  if (!pack || !key) return jsonError("Geçersiz istek.", 400);

  const result = await buyPack(user.id, pack, key);
  if (!result.ok) return jsonError(result.error, result.status);
  return NextResponse.json({ openingId: result.value.opening.id, balance: result.value.balance });
}
