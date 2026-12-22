import { NextResponse } from "next/server";
import { RATE_LIMITS } from "@/lib/config";
import { getCurrentUser } from "@/server/modules/auth/current-user";
import { consumeRateLimit } from "@/server/modules/auth/rate-limit";
import { parseMessage } from "@/server/modules/social/message-logic";
import { getThread, sendMessage } from "@/server/modules/social/messages";
import { jsonError, readJsonObject, rejectCrossOrigin } from "@/server/http";

const NOT_FRIEND = "Arkadaş bulunamadı.";

export async function GET(request: Request) {
  const user = await getCurrentUser();
  if (!user) return jsonError("Giriş yapmalısın.", 401);
  const thread = await getThread(user.id, new URL(request.url).searchParams.get("with") ?? "");
  return thread ? NextResponse.json(thread) : jsonError(NOT_FRIEND, 404);
}

export async function POST(request: Request) {
  const blocked = rejectCrossOrigin(request);
  if (blocked) return blocked;
  const user = await getCurrentUser();
  if (!user) return jsonError("Giriş yapmalısın.", 401);
  const rl = RATE_LIMITS.economyUser;
  if (!(await consumeRateLimit(`message:${user.id}`, rl.max, rl.windowMs))) return jsonError("Çok hızlı yazıyorsun. Biraz bekle.", 429);
  const body = await readJsonObject(request);
  const text = parseMessage(body?.text);
  if (!text || typeof body?.to !== "string") return jsonError("Mesaj 1-300 karakter olmalı.", 400);
  return (await sendMessage(user.id, body.to, text)) ? NextResponse.json({ ok: true }) : jsonError(NOT_FRIEND, 404);
}
