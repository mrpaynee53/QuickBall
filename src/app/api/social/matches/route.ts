import { NextResponse } from "next/server";
import { RATE_LIMITS } from "@/lib/config";
import { getCurrentUser } from "@/server/modules/auth/current-user";
import { consumeRateLimit } from "@/server/modules/auth/rate-limit";
import { runMatchAction } from "@/server/modules/matches/service";
import { parseMatchAction } from "@/server/modules/social/social-logic";
import { jsonError, readJsonObject, rejectCrossOrigin } from "@/server/http";

/** One endpoint for every match invite action: { action: "invite" | "accept" | "decline" | "cancel", ... }. */
export async function POST(request: Request) {
  const blocked = rejectCrossOrigin(request);
  if (blocked) return blocked;
  const user = await getCurrentUser();
  if (!user) return jsonError("Giriş yapmalısın.", 401);
  const rl = RATE_LIMITS.economyUser;
  if (!(await consumeRateLimit(`matchinvite:${user.id}`, rl.max, rl.windowMs))) {
    return jsonError("Çok fazla deneme yapıldı. Lütfen biraz sonra tekrar dene.", 429);
  }

  const action = parseMatchAction(await readJsonObject(request));
  if (!action) return jsonError("Geçersiz istek.", 400);

  const result = await runMatchAction(user.id, action);
  if (!result.ok) return jsonError(result.error, result.status);
  return NextResponse.json(result.value);
}
