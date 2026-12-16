import { NextResponse } from "next/server";
import { RATE_LIMITS } from "@/lib/config";
import { getCurrentUser } from "@/server/modules/auth/current-user";
import { consumeRateLimit } from "@/server/modules/auth/rate-limit";
import { bulkSell } from "@/server/modules/inventory/bulk-sell-service";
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
  const mode = body?.mode;
  const cardIds = body?.cardIds ?? [];
  if (mode !== "selected" && mode !== "duplicates") return jsonError("Geçersiz istek.", 400);
  if (!Array.isArray(cardIds) || cardIds.length > 100 || !cardIds.every((c) => typeof c === "string" && c.length <= 200)) {
    return jsonError("Geçersiz istek.", 400);
  }
  const e = body?.expected as { count?: unknown; payout?: unknown } | null | undefined;
  const expected = e && typeof e.count === "number" && typeof e.payout === "number" ? { count: e.count, payout: e.payout } : null;

  const result = await bulkSell(user.id, { mode, cardIds: cardIds as string[], expected });
  if (!result.ok) return jsonError(result.error, result.status);
  return NextResponse.json(result.value);
}
