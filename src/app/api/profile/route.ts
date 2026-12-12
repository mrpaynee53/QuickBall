import { NextResponse } from "next/server";
import { getCurrentUser } from "@/server/modules/auth/current-user";
import { updateDisplayName } from "@/server/modules/users/service";
import { jsonError, readJsonObject, rejectCrossOrigin } from "@/server/http";

export async function PATCH(request: Request) {
  const blocked = rejectCrossOrigin(request);
  if (blocked) return blocked;

  const user = await getCurrentUser();
  if (!user) return jsonError("Giriş yapmalısın.", 401);

  const body = await readJsonObject(request);
  if (!body) return jsonError("Geçersiz istek.", 400);

  const result = await updateDisplayName(user.id, body.displayName);
  if (!result.ok) return jsonError(result.error, 400);
  return NextResponse.json({ displayName: result.displayName });
}
