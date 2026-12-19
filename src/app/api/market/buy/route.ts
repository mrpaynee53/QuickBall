import { NextResponse } from "next/server";
import { RATE_LIMITS } from "@/lib/config";
import { getCurrentUser } from "@/server/modules/auth/current-user";
import { consumeRateLimit } from "@/server/modules/auth/rate-limit";
import { parseBuyInput } from "@/server/modules/market/market-logic";
import { buyCard } from "@/server/modules/market/service";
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

  const cardId = parseBuyInput(await readJsonObject(request));
  if (!cardId) return jsonError("Geçersiz istek.", 400);

  const result = await buyCard(user.id, cardId);
  if (!result.ok) return jsonError(result.error, result.status);
  return NextResponse.json(result.value);
}
