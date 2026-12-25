import { NextResponse } from "next/server";
import { parseFeedback } from "@/lib/feedback";
import { getCurrentUser } from "@/server/modules/auth/current-user";
import { prisma } from "@/server/db/client";
import { jsonError, readJsonObject, rejectCrossOrigin } from "@/server/http";

export async function POST(request: Request) {
  const blocked = rejectCrossOrigin(request);
  if (blocked) return blocked;
  const user = await getCurrentUser();
  if (!user) return jsonError("Giriş yapmalısın.", 401);

  const body = await readJsonObject(request);
  const message = parseFeedback(body?.message);
  if (!message) return jsonError("Mesaj en az 5 karakter olmalı.", 400);

  await prisma.feedback.create({ data: { userId: user.id, message } });
  return NextResponse.json({ ok: true }, { status: 201 });
}
