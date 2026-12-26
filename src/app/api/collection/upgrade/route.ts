import { NextResponse } from "next/server";
import { RATE_LIMITS } from "@/lib/config";
import { getCurrentUser } from "@/server/modules/auth/current-user";
import { consumeRateLimit } from "@/server/modules/auth/rate-limit";
import { getUpgradeCopies, upgradeCopy } from "@/server/modules/upgrades/service";
import { jsonError, readJsonObject, rejectCrossOrigin } from "@/server/http";

/** Upgrade one owned copy: { userCardId, add }. The server checks ownership, the rules and the balance. */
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
  const userCardId = body?.userCardId;
  const add = body?.add;
  if (typeof userCardId !== "string" || userCardId.length < 1 || userCardId.length > 64 || typeof add !== "number") return jsonError("Geçersiz istek.", 400);

  const result = await upgradeCopy(user.id, userCardId, add);
  if (!result.ok) return jsonError(result.error, result.status);
  return NextResponse.json(result.value);
}

/** The player's copies of a card with their upgrade prices: ?cardId= */
export async function GET(request: Request) {
  const user = await getCurrentUser();
  if (!user) return jsonError("Giriş yapmalısın.", 401);
  const cardId = new URL(request.url).searchParams.get("cardId");
  if (!cardId || cardId.length > 200) return jsonError("Geçersiz istek.", 400);
  return NextResponse.json({ copies: await getUpgradeCopies(user.id, cardId) });
}
