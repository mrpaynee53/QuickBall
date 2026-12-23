import { NextResponse } from "next/server";
import { getCurrentUser } from "@/server/modules/auth/current-user";
import { settleBets } from "@/server/modules/bets/service";
import { getLiveMatchId } from "@/server/modules/matches/service";
import { getUnread } from "@/server/modules/social/messages";
import { jsonError } from "@/server/http";

/** Polled by every open page: a match to jump to, and the unread badge. */
export async function GET() {
  const user = await getCurrentUser();
  if (!user) return jsonError("Giriş yapmalısın.", 401);
  await settleBets(user.id);
  const [matchId, unread] = await Promise.all([getLiveMatchId(user.id), getUnread(user.id)]);
  return NextResponse.json({ matchId, ...unread });
}
