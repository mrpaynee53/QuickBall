import { NextResponse } from "next/server";
import { RATE_LIMITS } from "@/lib/config";
import { toCardViewData } from "@/server/modules/cards/card-attributes";
import { getCurrentUser } from "@/server/modules/auth/current-user";
import { consumeRateLimit } from "@/server/modules/auth/rate-limit";
import { withLearnedPositions } from "@/server/modules/positions/position-logic";
import { getLearnedPositions } from "@/server/modules/positions/service";
import { parsePickerQuery } from "@/server/modules/squad/copies-query";
import { listPickerCards } from "@/server/modules/squad/service";
import { jsonError } from "@/server/http";

/** The player's own cards for the Team page picker: ?q=&position=&page= */
export async function GET(request: Request) {
  const user = await getCurrentUser();
  if (!user) return jsonError("Giriş yapmalısın.", 401);
  const rl = RATE_LIMITS.economyUser;
  if (!(await consumeRateLimit(`teamlist:${user.id}`, rl.max, rl.windowMs))) {
    return jsonError("Çok fazla deneme yapıldı. Lütfen biraz sonra tekrar dene.", 429);
  }
  const result = await listPickerCards(user.id, parsePickerQuery(new URL(request.url).searchParams));
  const learned = await getLearnedPositions(user.id, result.items.map((i) => i.card.id));
  return NextResponse.json({
    total: result.total,
    page: result.page,
    pageCount: result.pageCount,
    items: result.items.map((i) => ({ userCardId: i.userCardId, inSquad: i.inSquad, card: toCardViewData(withLearnedPositions(i.card, learned)) })),
  });
}
