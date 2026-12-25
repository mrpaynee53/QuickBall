import { NextResponse } from "next/server";
import { RATE_LIMITS } from "@/lib/config";
import { parseKit } from "@/lib/kit";
import { getCurrentUser } from "@/server/modules/auth/current-user";
import { consumeRateLimit } from "@/server/modules/auth/rate-limit";
import { prisma } from "@/server/db/client";
import { jsonError, readJsonObject, rejectCrossOrigin } from "@/server/http";

export async function POST(request: Request) {
  const blocked = rejectCrossOrigin(request);
  if (blocked) return blocked;
  const user = await getCurrentUser();
  if (!user) return jsonError("Giriş yapmalısın.", 401);
  const rl = RATE_LIMITS.economyUser;
  if (!(await consumeRateLimit(`club:${user.id}`, rl.max, rl.windowMs))) return jsonError("Çok fazla deneme. Biraz sonra tekrar dene.", 429);
  const body = await readJsonObject(request);
  const homeKit = parseKit(body?.homeKit);
  const awayKit = parseKit(body?.awayKit);
  if (!homeKit || !awayKit) return jsonError("Geçersiz renk.", 400);
  await prisma.user.update({ where: { id: user.id }, data: { homeKit, awayKit } });
  return NextResponse.json({ ok: true });
}
