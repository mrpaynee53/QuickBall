import { prisma } from "@/server/db/client";
import { validateDisplayName } from "@/lib/validation";

export async function updateDisplayName(
  userId: string,
  input: unknown,
): Promise<{ ok: true; displayName: string } | { ok: false; error: string }> {
  const r = validateDisplayName(input);
  if (!r.ok) return { ok: false, error: r.error };
  await prisma.user.update({ where: { id: userId }, data: { displayName: r.value } });
  return { ok: true, displayName: r.value };
}
