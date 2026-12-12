import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { SESSION_COOKIE_NAME } from "@/lib/config";
import { logoutByToken } from "@/server/modules/auth/service";
import { clearSessionCookie, rejectCrossOrigin } from "@/server/http";

export async function POST(request: Request) {
  const blocked = rejectCrossOrigin(request);
  if (blocked) return blocked;

  const store = await cookies();
  const token = store.get(SESSION_COOKIE_NAME)?.value;
  if (token) await logoutByToken(token);

  const res = NextResponse.json({ ok: true });
  clearSessionCookie(res);
  return res;
}
