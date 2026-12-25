import { NextResponse } from "next/server";
import { RATE_LIMITS } from "@/lib/config";
import { getCurrentUser } from "@/server/modules/auth/current-user";
import { consumeRateLimit } from "@/server/modules/auth/rate-limit";
import { listSocial, runFriendAction } from "@/server/modules/social/friends-service";
import { parseFriendAction } from "@/server/modules/social/social-logic";
import { jsonError, readJsonObject, rejectCrossOrigin } from "@/server/http";

/** The signed-in player's friends, for the chat side tab. */
export async function GET() {
  const user = await getCurrentUser();
  if (!user) return jsonError("Giriş yapmalısın.", 401);
  const { friends } = await listSocial(user.id);
  return NextResponse.json({ friends: friends.map(({ username, displayName }) => ({ username, displayName })) });
}

/** One endpoint for every friend action: { action: "request" | "accept" | "reject" | "remove", ... }. */
export async function POST(request: Request) {
  const blocked = rejectCrossOrigin(request);
  if (blocked) return blocked;
  const user = await getCurrentUser();
  if (!user) return jsonError("Giriş yapmalısın.", 401);
  const rl = RATE_LIMITS.economyUser;
  if (!(await consumeRateLimit(`social:${user.id}`, rl.max, rl.windowMs))) {
    return jsonError("Çok fazla deneme yapıldı. Lütfen biraz sonra tekrar dene.", 429);
  }

  const action = parseFriendAction(await readJsonObject(request));
  if (!action) return jsonError("Geçersiz istek.", 400);

  const result = await runFriendAction(user.id, action);
  if (!result.ok) return jsonError(result.error, result.status);
  return NextResponse.json(result.value);
}
