import { NextResponse } from "next/server";
import { RATE_LIMITS } from "@/lib/config";
import { getCurrentUser } from "@/server/modules/auth/current-user";
import { consumeRateLimit } from "@/server/modules/auth/rate-limit";
import { isPosition } from "@/server/modules/positions/position-logic";
import { learnPosition } from "@/server/modules/positions/service";
import { jsonError, readJsonObject, rejectCrossOrigin } from "@/server/http";

/** Learn a new position for a card: { cardId, position }. The server checks ownership, the rules and the balance. */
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
  const position = body?.position;
  if (typeof cardId !== "string" || cardId.length < 1 || cardId.length > 200 || !isPosition(position)) return jsonError("Geçersiz istek.", 400);

  const result = await learnPosition(user.id, cardId, position);
  if (!result.ok) return jsonError(result.error, result.status);
  return NextResponse.json(result.value);
}
