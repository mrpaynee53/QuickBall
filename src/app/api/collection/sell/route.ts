import { NextResponse } from "next/server";
import { RATE_LIMITS } from "@/lib/config";
import { getCurrentUser } from "@/server/modules/auth/current-user";
import { consumeRateLimit } from "@/server/modules/auth/rate-limit";
import { sellOwnedCard } from "@/server/modules/inventory/sell-service";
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
  const cardId = body?.cardId;
  if (typeof cardId !== "string" || cardId.length < 1 || cardId.length > 200) return jsonError("Geçersiz istek.", 400);

  const result = await sellOwnedCard(user.id, cardId);
  if (!result.ok) return jsonError(result.error, result.status);
  return NextResponse.json(result.value);
}
