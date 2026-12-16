import { NextResponse } from "next/server";
import { RATE_LIMITS } from "@/lib/config";
import { getCurrentUser } from "@/server/modules/auth/current-user";
import { consumeRateLimit } from "@/server/modules/auth/rate-limit";
import { resolveOpening } from "@/server/modules/packs/service";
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
  const openingId = body?.openingId;
  const action = body?.action;
  if (typeof openingId !== "string" || openingId.length < 1 || openingId.length > 64) return jsonError("Geçersiz istek.", 400);
  if (action !== "keep" && action !== "sell") return jsonError("Geçersiz istek.", 400);

  const result = await resolveOpening(user.id, openingId, action);
  if (!result.ok) return jsonError(result.error, result.status);
  return NextResponse.json(result.value);
}
