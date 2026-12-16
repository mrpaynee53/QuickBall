import { NextResponse } from "next/server";
import { clubKey, parseClub } from "@/lib/club";
import { RATE_LIMITS } from "@/lib/config";
import { getCurrentUser } from "@/server/modules/auth/current-user";
import { consumeRateLimit } from "@/server/modules/auth/rate-limit";
import { saveClub } from "@/server/modules/users/service";
import { jsonError, readJsonObject, rejectCrossOrigin } from "@/server/http";

export async function POST(request: Request) {
  const blocked = rejectCrossOrigin(request);
  if (blocked) return blocked;
  const user = await getCurrentUser();
  if (!user) return jsonError("Giriş yapmalısın.", 401);
  const rl = RATE_LIMITS.economyUser;
  if (!(await consumeRateLimit(`club:${user.id}`, rl.max, rl.windowMs))) return jsonError("Çok fazla deneme. Biraz sonra tekrar dene.", 429);
  const body = await readJsonObject(request);
  const club = parseClub(body?.name, body?.logo);
  if (!club.ok) return jsonError(club.error, 400);
  if (!(await saveClub(user.id, club.name, clubKey(club.name), club.logo))) return jsonError("Bu takım adı alınmış.", 409);
  return NextResponse.json({ ok: true });
}
