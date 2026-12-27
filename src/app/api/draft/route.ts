import { NextResponse } from "next/server";
import { getCurrentUser } from "@/server/modules/auth/current-user";
import { consumeRateLimit } from "@/server/modules/auth/rate-limit";
import { chooseFormation, claimDraft, openSlot, pickCard, swapSlots, playRound, startDraft } from "@/server/modules/draft/service";
import { jsonError, readJsonObject, rejectCrossOrigin } from "@/server/http";

/** The client only says what it chose; offers, results and rewards are decided on the server. */
export async function POST(request: Request) {
  const blocked = rejectCrossOrigin(request);
  if (blocked) return blocked;
  const user = await getCurrentUser();
  if (!user) return jsonError("Giriş yapmalısın.", 401);
  if (!(await consumeRateLimit(`draft:${user.id}`, 150, 10 * 60 * 1000))) {
    return jsonError("Çok fazla deneme yapıldı. Lütfen biraz sonra tekrar dene.", 429);
  }
  const body = await readJsonObject(request);
  const value = typeof body?.value === "string" ? body.value.slice(0, 200) : "";
  const result =
    body?.action === "start" ? await startDraft(user.id)
    : body?.action === "formation" ? await chooseFormation(user.id, value)
    : body?.action === "open" ? await openSlot(user.id, value)
    : body?.action === "swap" ? await swapSlots(user.id, value)
    : body?.action === "pick" ? await pickCard(user.id, value)
    : body?.action === "play" ? await playRound(user.id)
    : body?.action === "claim" ? await claimDraft(user.id, value)
    : null;
  if (!result) return jsonError("Geçersiz istek.", 400);
  if (!result.ok) return jsonError(result.error, result.status);
  return NextResponse.json(result.value);
}
