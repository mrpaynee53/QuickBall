import { NextResponse } from "next/server";
import { RATE_LIMITS } from "@/lib/config";
import { toCardViewData } from "@/components/cards/card-adapter";
import { getCurrentUser } from "@/server/modules/auth/current-user";
import { consumeRateLimit } from "@/server/modules/auth/rate-limit";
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
  return NextResponse.json({
    total: result.total,
    page: result.page,
    pageCount: result.pageCount,
    items: result.items.map((i) => ({ userCardId: i.userCardId, inSquad: i.inSquad, card: toCardViewData(i.card) })),
  });
}
