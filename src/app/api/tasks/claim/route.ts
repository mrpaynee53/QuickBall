import { NextResponse } from "next/server";
import { RATE_LIMITS } from "@/lib/config";
import { getCurrentUser } from "@/server/modules/auth/current-user";
import { consumeRateLimit } from "@/server/modules/auth/rate-limit";
import { claimDailyReward } from "@/server/modules/tasks/service";
import { jsonError, rejectCrossOrigin } from "@/server/http";

/** Take today's reward for finishing all five daily tasks. The server checks the tasks again. */
export async function POST(request: Request) {
  const blocked = rejectCrossOrigin(request);
  if (blocked) return blocked;
  const user = await getCurrentUser();
  if (!user) return jsonError("Giriş yapmalısın.", 401);
  const rl = RATE_LIMITS.economyUser;
  if (!(await consumeRateLimit(`economy:${user.id}`, rl.max, rl.windowMs))) {
    return jsonError("Çok fazla deneme yapıldı. Lütfen biraz sonra tekrar dene.", 429);
  }

  const result = await claimDailyReward(user.id);
  if (!result.ok) return jsonError(result.error, result.status);
  return NextResponse.json(result.value);
}
