import { NextResponse } from "next/server";
import { getCurrentUser } from "@/server/modules/auth/current-user";
import { getLobby, setReady } from "@/server/modules/matches/service";
import { jsonError, readJsonObject, rejectCrossOrigin } from "@/server/http";

export async function GET(request: Request) {
  const user = await getCurrentUser();
  if (!user) return jsonError("Giriş yapmalısın.", 401);
  const lobby = await getLobby(user.id, new URL(request.url).searchParams.get("id") ?? "");
  return lobby ? NextResponse.json(lobby) : jsonError("Maç bulunamadı.", 404);
}

export async function POST(request: Request) {
  const blocked = rejectCrossOrigin(request);
  if (blocked) return blocked;
  const user = await getCurrentUser();
  if (!user) return jsonError("Giriş yapmalısın.", 401);
  const id = (await readJsonObject(request))?.matchId;
  if (typeof id !== "string") return jsonError("Geçersiz istek.", 400);
  await setReady(user.id, id);
  const lobby = await getLobby(user.id, id);
  return lobby ? NextResponse.json(lobby) : jsonError("Maç bulunamadı.", 404);
}
