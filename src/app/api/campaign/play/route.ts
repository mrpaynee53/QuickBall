import { NextResponse } from "next/server";
import { RATE_LIMITS } from "@/lib/config";
import { getCurrentUser } from "@/server/modules/auth/current-user";
import { consumeRateLimit } from "@/server/modules/auth/rate-limit";
import { parseLevel } from "@/server/modules/matches/campaign-logic";
import { playLevel } from "@/server/modules/matches/campaign-service";
import { jsonError, readJsonObject, rejectCrossOrigin } from "@/server/http";

/** The client only says which level; teams, result and rewards are decided on the server. */
export async function POST(request: Request) {
  const blocked = rejectCrossOrigin(request);
  if (blocked) return blocked;
  const user = await getCurrentUser();
  if (!user) return jsonError("Giriş yapmalısın.", 401);
  const rl = RATE_LIMITS.economyUser;
  if (!(await consumeRateLimit(`campaign:${user.id}`, rl.max, rl.windowMs))) {
    return jsonError("Çok fazla deneme yapıldı. Lütfen biraz sonra tekrar dene.", 429);
  }

  const body = await readJsonObject(request);
  const level = parseLevel(body?.level);
  if (level === null) return jsonError("Geçersiz istek.", 400);

  const result = await playLevel(user.id, level);
  if (!result.ok) return jsonError(result.error, result.status);
  return NextResponse.json(result.value);
}
