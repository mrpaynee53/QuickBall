import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/server/modules/auth/current-user";
import { sellValueOrNull } from "@/server/modules/economy/economy-logic";
import { listUnopenedPacks } from "@/server/modules/packs/inventory-service";
import { PACKS, PACK_TYPES } from "@/server/modules/packs/pack-logic";
import { getPendingOpening } from "@/server/modules/packs/service";
import { toCardViewData } from "@/components/cards/card-adapter";
import { toCardViewData as withStats } from "@/server/modules/cards/card-attributes";
import { PackArea, type PackInfo } from "@/components/packs/PackArea";

export const metadata: Metadata = { title: "Paketler" };

// Always fresh: the balance and a waiting card change with every purchase.
export const dynamic = "force-dynamic";

export default async function PacksPage({ searchParams }: { searchParams: Promise<{ ac?: string }> }) {
  const { ac } = await searchParams;
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  const [opening, owned] = await Promise.all([getPendingOpening(user.id), listUnopenedPacks(user.id)]);
  const packs: PackInfo[] = PACK_TYPES.map((id) => ({
    id,
    name: PACKS[id].name,
    price: PACKS[id].price,
    description: PACKS[id].description,
  }));
  const pending = opening
    ? {
        id: opening.id,
        pack: opening.pack,
        packName: PACKS[opening.pack].name,
        sellValue: sellValueOrNull(opening.card.ovr),
        card: opening.card.category === "GOLD" ? withStats(opening.card) : toCardViewData(opening.card),
      }
    : null;

  return (
    <>
      <div className="page-head">
        <h1>Paketler</h1>
        <p>Paket aç, yeni kartlar kazan. Her paket 1 kart verir.</p>
      </div>
      <PackArea packs={packs} balance={user.coins} pending={pending} owned={owned} opened={ac ?? null} />
    </>
  );
}
