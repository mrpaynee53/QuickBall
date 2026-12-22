import { NextResponse } from "next/server";
import { validateUsername } from "@/lib/validation";
import { isAdmin, parseGrantAmount } from "@/server/modules/admin/admin-logic";
import { getCurrentUser } from "@/server/modules/auth/current-user";
import { prisma } from "@/server/db/client";
import { applyCoinChange, lockUser } from "@/server/modules/economy/service";
import { jsonError, readJsonObject, rejectCrossOrigin } from "@/server/http";

/** Gives coins to a player. Admin only (everyone else gets 404); every grant is written to the ledger. */
export async function POST(request: Request) {
  const blocked = rejectCrossOrigin(request);
  if (blocked) return blocked;
  const user = await getCurrentUser();
  if (!user || !isAdmin(user.username, process.env.ADMIN_USERNAME)) return jsonError("Bulunamadı.", 404);

  const body = await readJsonObject(request);
  const name = validateUsername(body?.username);
  const amount = parseGrantAmount(body?.amount);
  if (!name.ok) return jsonError(name.error, 400);
  if (amount === null) return jsonError("Miktar 1 ile 10.000.000 arasında tam sayı olmalı.", 400);

  const target = await prisma.user.findUnique({ where: { username: name.value }, select: { id: true } });
  if (!target) return jsonError("Bu kullanıcı adıyla oyuncu bulunamadı.", 404);

  const balance = await prisma.$transaction(async (tx) => {
    await lockUser(tx, target.id);
    return applyCoinChange(tx, target.id, amount, "ADMIN_GRANT", `admin:${user.id}`);
  });
  if (balance === null) return jsonError("Coin verilemedi.", 500);
  return NextResponse.json({ username: name.value, amount, balance });
}
