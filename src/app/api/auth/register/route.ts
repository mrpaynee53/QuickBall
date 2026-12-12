import { NextResponse } from "next/server";
import { registerUser } from "@/server/modules/auth/service";
import { getClientIp, jsonError, readJsonObject, rejectCrossOrigin, setSessionCookie } from "@/server/http";

export async function POST(request: Request) {
  const blocked = rejectCrossOrigin(request);
  if (blocked) return blocked;
  const body = await readJsonObject(request);
  if (!body) return jsonError("Geçersiz istek.", 400);

  const result = await registerUser({
    username: body.username,
    password: body.password,
    inviteCode: body.inviteCode,
    ip: getClientIp(request),
  });
  if (!result.ok) return jsonError(result.error, result.status);

  const res = NextResponse.json({ ok: true }, { status: 201 });
  setSessionCookie(res, result.value.token);
  return res;
}
