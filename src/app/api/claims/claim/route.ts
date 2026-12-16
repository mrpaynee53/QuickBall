import { NextResponse } from "next/server";
import { RATE_LIMITS } from "@/lib/config";
import { getCurrentUser } from "@/server/modules/auth/current-user";
import { consumeRateLimit } from "@/server/modules/auth/rate-limit";
import { parseClaimKind } from "@/server/modules/claims/claim-rules";
import { claimCards } from "@/server/modules/claims/service";
import { toCardViewData } from "@/components/cards/card-adapter";
import { sellValueOrNull } from "@/server/modules/economy/economy-logic";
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
  const kind = parseClaimKind(body?.kind);
  if (!kind) return jsonError("Geçersiz istek.", 400);

  const result = await claimCards(user.id, kind);
  if (!result.ok) {
    return NextResponse.json({ error: result.error, remainingMs: result.remainingMs ?? null }, { status: result.status });
  }
  const cards = result.value.cards.map((c) => ({
    userCardId: c.userCardId,
    cardId: c.card.id,
    sellValue: sellValueOrNull(c.card.ovr),
    card: toCardViewData(c.card),
  }));
  return NextResponse.json({ cards });
}
