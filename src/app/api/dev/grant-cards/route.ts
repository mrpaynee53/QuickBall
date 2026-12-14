// TEMPORARY test tool, see src/server/modules/inventory/dev-grant-logic.ts.
// Works only for the usernames in the DEV_GRANT_USERNAME environment variable; everyone else gets 404.
import { grantRandomCards } from "@/server/modules/inventory/dev-grant";
import { isDevGrantUser, parseGrantInput } from "@/server/modules/inventory/dev-grant-logic";
import { getCurrentUser } from "@/server/modules/auth/current-user";
import { consumeRateLimit } from "@/server/modules/auth/rate-limit";
import { jsonError, rejectCrossOrigin } from "@/server/http";

export async function POST(request: Request) {
  const blocked = rejectCrossOrigin(request);
  if (blocked) return blocked;

  const user = await getCurrentUser();
  if (!user || !isDevGrantUser(user.username, process.env.DEV_GRANT_USERNAME)) return jsonError("Bulunamadı.", 404);
  if (!(await consumeRateLimit(`devgrant:${user.id}`, 30, 10 * 60 * 1000))) {
    return jsonError("Çok fazla deneme yapıldı. Lütfen biraz sonra tekrar dene.", 429);
  }

  const form = await request.formData().catch(() => null);
  const input = form ? parseGrantInput(form.get("pool"), form.get("count")) : null;
  if (!input) return jsonError("Geçersiz istek.", 400);

  await grantRandomCards(user.id, input.pool, input.count);
  return new Response(null, { status: 303, headers: { Location: "/collection" } });
}
