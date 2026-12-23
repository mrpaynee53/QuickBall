import { NextResponse } from "next/server";
import { RATE_LIMITS } from "@/lib/config";
import { getCurrentUser } from "@/server/modules/auth/current-user";
import { consumeRateLimit } from "@/server/modules/auth/rate-limit";
import { parseStake } from "@/server/modules/bets/bet-logic";
import { listBets, placeBet } from "@/server/modules/bets/service";
import { jsonError, readJsonObject, rejectCrossOrigin } from "@/server/http";

export async function GET() {
  const user = await getCurrentUser();
  if (!user) return jsonError("Giriş yapmalısın.", 401);
  return NextResponse.json(await listBets(user.id));
}

export async function POST(request: Request) {
  const blocked = rejectCrossOrigin(request);
  if (blocked) return blocked;
  const user = await getCurrentUser();
  if (!user) return jsonError("Giriş yapmalısın.", 401);
  const rl = RATE_LIMITS.economyUser;
  if (!(await consumeRateLimit(`bet:${user.id}`, rl.max, rl.windowMs))) return jsonError("Çok fazla deneme. Biraz bekle.", 429);
  const body = await readJsonObject(request);
  const pick = body?.pick;
  const stake = parseStake(body?.stake);
  if (typeof body?.matchId !== "string" || (pick !== "home" && pick !== "draw" && pick !== "away")) return jsonError("Geçersiz istek.", 400);
  if (stake === null) return jsonError("Bahis 100 ile 50.000 coin arasında olmalı.", 400);
  const result = await placeBet(user.id, body.matchId, pick, stake);
  return result.ok ? NextResponse.json({ ok: true }) : jsonError(result.error, result.status);
}
