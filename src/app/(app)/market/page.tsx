import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/server/modules/auth/current-user";
import {
  COLLECTION_CATEGORIES,
  COLLECTION_POSITIONS,
  hasActiveFilters,
  parseCollectionQuery,
  toQueryString,
  type RawParams,
} from "@/server/modules/inventory/collection-query";
import { listMarket } from "@/server/modules/market/service";
import { PlayerCard } from "@/components/cards/PlayerCard";
import { toCardViewData } from "@/components/cards/card-adapter";
import { Pagination } from "@/components/collection/Pagination";
import { BuyCardButton } from "@/components/market/BuyCardButton";
import { Button } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { Field } from "@/components/ui/Field";
import { Select } from "@/components/ui/Select";

export const metadata: Metadata = { title: "Market" };

// Always fresh: the balance and the owned counts change with every purchase.
export const dynamic = "force-dynamic";

const CATEGORY_LABELS: Record<string, string> = {
  BRONZE: "Bronze", SILVER: "Silver", GOLD: "Gold", TOTW: "TOTW", THUNDERSTRUCK: "Thunderstruck", UCL: "UCL", ICON: "Icon",
};

export default async function MarketPage({ searchParams }: { searchParams: Promise<RawParams> }) {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  const filters = parseCollectionQuery(await searchParams);
  const filtered = hasActiveFilters(filters);
  const { items, total, page, pageCount } = await listMarket(user.id, filters);

  return (
    <>
      <div className="page-head">
        <h1>Market</h1>
        <p>İstediğin kartı coinle al. {total.toLocaleString("tr-TR")} kart satışta, fiyat kartın değeri. Sattığında %85 geri alırsın.</p>
      </div>

      <details className="panel filter-bar" open={filtered}>
        <summary>Filtreler{filtered ? " · açık" : ""}</summary>
        <form className="filters" method="get">
          <Field id="q" label="Oyuncu ara" defaultValue={filters.q} autoComplete="off" maxLength={40} />
          <Select id="category" label="Kart türü" placeholder="Hepsi" defaultValue={filters.category ?? ""}
            options={COLLECTION_CATEGORIES.map((c) => ({ value: c, label: CATEGORY_LABELS[c] ?? c }))} />
          <Select id="position" label="Pozisyon" placeholder="Hepsi" defaultValue={filters.position ?? ""}
            options={COLLECTION_POSITIONS.map((p) => ({ value: p, label: p }))} />
          <Field id="ovrMin" label="En düşük OVR" type="number" inputMode="numeric" min={1} max={99} defaultValue={filters.ovrMin ?? ""} />
          <Field id="ovrMax" label="En yüksek OVR" type="number" inputMode="numeric" min={1} max={99} defaultValue={filters.ovrMax ?? ""} />
          <div className="filters-actions">
            <Button variant="primary" type="submit">Filtrele</Button>
            {filtered ? <Link className="btn btn-secondary" href="/market">Temizle</Link> : null}
          </div>
        </form>
      </details>

      {items.length === 0 ? (
        <section className="panel">
          <EmptyState icon="market" title="Eşleşen kart yok" description="Filtreleri değiştirip tekrar dene." />
        </section>
      ) : (
        <>
          <div className="card-grid">
            {items.map(({ card, price, owned }) => (
              <div key={card.id} className="card-slot market-slot">
                <PlayerCard card={toCardViewData(card)} />
                {owned > 0 ? <span className="card-count" title={`Sende ${owned} adet var`}>×{owned}</span> : null}
                <BuyCardButton cardId={card.id} price={price} canAfford={user.coins >= price} />
              </div>
            ))}
          </div>
          <Pagination
            page={page}
            pageCount={pageCount}
            prevHref={`/market${toQueryString(filters, page - 1)}`}
            nextHref={`/market${toQueryString(filters, page + 1)}`}
          />
        </>
      )}
    </>
  );
}
