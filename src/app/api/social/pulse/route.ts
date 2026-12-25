import { NextResponse } from "next/server";
import { getCurrentUser } from "@/server/modules/auth/current-user";
import { settleBets } from "@/server/modules/bets/service";
import { getLiveMatchId } from "@/server/modules/matches/service";
import { getLiveCampaignMatchId } from "@/server/modules/matches/campaign-service";
import { getUnread } from "@/server/modules/social/messages";
import { jsonError } from "@/server/http";

/** Polled by every open page: a match to jump to, the match in progress and the unread badge. */
export async function GET() {
  const user = await getCurrentUser();
  if (!user) return jsonError("Giriş yapmalısın.", 401);
  await settleBets(user.id);
  const [matchId, campaignId, unread] = await Promise.all([getLiveMatchId(user.id), getLiveCampaignMatchId(user.id), getUnread(user.id)]);
  // matchId: friend match, the watcher opens it once. live: link for the "match in progress" sign (never auto-opened for campaign).
  const live = matchId ? `/matches/${matchId}` : campaignId ? `/matches/campaign/${campaignId}` : null;
  return NextResponse.json({ matchId, live, coins: user.coins, ...unread });
}
