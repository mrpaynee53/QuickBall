import { NextResponse } from "next/server";
import { getCurrentUser } from "@/server/modules/auth/current-user";
import { getLiveMatchId } from "@/server/modules/matches/service";
import { jsonError } from "@/server/http";

export async function GET() {
  const user = await getCurrentUser();
  if (!user) return jsonError("Giriş yapmalısın.", 401);
  return NextResponse.json({ matchId: await getLiveMatchId(user.id) });
}
