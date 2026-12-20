import { NextResponse } from "next/server";
import { RATE_LIMITS } from "@/lib/config";
import { getCurrentUser } from "@/server/modules/auth/current-user";
import { consumeRateLimit } from "@/server/modules/auth/rate-limit";
import { openOwnedPack } from "@/server/modules/packs/inventory-service";
import { jsonError, readJsonObject, rejectCrossOrigin } from "@/server/http";

/** Open a pack won in a match: { packId }. */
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
  const packId = body?.packId;
  if (typeof packId !== "string" || packId.length < 1 || packId.length > 64) return jsonError("Geçersiz istek.", 400);

  const result = await openOwnedPack(user.id, packId);
  if (!result.ok) return jsonError(result.error, result.status);
  return NextResponse.json(result.value);
}
