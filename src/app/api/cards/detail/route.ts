import { NextResponse } from "next/server";
import { RATE_LIMITS } from "@/lib/config";
import { getCurrentUser } from "@/server/modules/auth/current-user";
import { consumeRateLimit } from "@/server/modules/auth/rate-limit";
import { getCardDetail } from "@/server/modules/inventory/card-detail";
import { jsonError } from "@/server/http";

/** Detail of one of the player's own cards: ?cardId= */
export async function GET(request: Request) {
  const user = await getCurrentUser();
  if (!user) return jsonError("Giriş yapmalısın.", 401);
  const rl = RATE_LIMITS.economyUser;
  if (!(await consumeRateLimit(`carddetail:${user.id}`, rl.max, rl.windowMs))) {
    return jsonError("Çok fazla deneme yapıldı. Lütfen biraz sonra tekrar dene.", 429);
  }
  const cardId = new URL(request.url).searchParams.get("cardId");
  if (!cardId || cardId.length > 200) return jsonError("Geçersiz istek.", 400);

  const detail = await getCardDetail(user.id, cardId);
  if (!detail) return jsonError("Bu karta sahip değilsin.", 404);
  return NextResponse.json(detail);
}
