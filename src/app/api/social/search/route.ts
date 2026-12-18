import { NextResponse } from "next/server";
import { RATE_LIMITS } from "@/lib/config";
import { getCurrentUser } from "@/server/modules/auth/current-user";
import { consumeRateLimit } from "@/server/modules/auth/rate-limit";
import { searchPlayers } from "@/server/modules/social/friends-service";
import { jsonError } from "@/server/http";

/** Find players by username: ?q=ali (at least 3 characters). Returns only username, display name and club name. */
export async function GET(request: Request) {
  const user = await getCurrentUser();
  if (!user) return jsonError("Giriş yapmalısın.", 401);
  const rl = RATE_LIMITS.economyUser;
  if (!(await consumeRateLimit(`socialsearch:${user.id}`, rl.max, rl.windowMs))) {
    return jsonError("Çok fazla deneme yapıldı. Lütfen biraz sonra tekrar dene.", 429);
  }
  const result = await searchPlayers(user.id, new URL(request.url).searchParams.get("q"));
  if (!result.ok) return jsonError(result.error, result.status);
  return NextResponse.json({ items: result.value });
}
