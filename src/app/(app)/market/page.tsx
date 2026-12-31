import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/server/modules/auth/current-user";
import { COLLECTION_CATEGORIES, COLLECTION_POSITIONS, type RawParams } from "@/server/modules/inventory/collection-query";
import { hasActiveMarketFilters, marketQueryString, parseMarketQuery } from "@/server/modules/market/market-query";
import { getMarketClubGroups, getMarketCountries, listMarket } from "@/server/modules/market/service";
import { LEAGUE_NAMES, LEAGUE_ORDER } from "@/server/modules/cards/club-leagues";
import { LeagueClubSelect } from "@/components/market/LeagueClubSelect";
import { PlayerCard } from "@/components/cards/PlayerCard";
import { toCardViewData } from "@/server/modules/cards/card-attributes";
import { Pagination } from "@/components/collection/Pagination";
import { BuyCardButton } from "@/components/market/BuyCardButton";
import { Button } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { Field } from "@/components/ui/Field";
import { Select } from "@/components/ui/Select";
import "@/components/market/market.css";

export const metadata: Metadata = { title: "Market" };

// Always fresh: the balance and the owned counts change with every purchase.
export const dynamic = "force-dynamic";

const CATEGORY_LABELS: Record<string, string> = {
  BRONZE: "Bronze", SILVER: "Silver", GOLD: "Gold", TOTW: "TOTW", THUNDERSTRUCK: "Thunderstruck", UCL: "UCL", HERO: "Hero",
  WINTER: "Winter Wildcards",
  SCREAM: "Ultimate Scream",
  HALL: "Hall of FUT",
  UNLEASHED: "Hall of FUT Unleashed", ICON: "Icon",
};

export default async function MarketPage({ searchParams }: { searchParams: Promise<RawParams> }) {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  const filters = parseMarketQuery(await searchParams);
  const filtered = hasActiveMarketFilters(filters);
  const [{ items, total, page, pageCount }, countries, clubGroups] = await Promise.all([listMarket(user.id, filters), getMarketCountries(), getMarketClubGroups()]);
  // Leagues that have at least one club in the data.
  const leagues = LEAGUE_ORDER.filter((l) => clubGroups[l].length > 0).map((l) => ({ id: l, name: LEAGUE_NAMES[l] }));

  return (
    <>
      <div className="page-head">
        <h1>Market</h1>
        <p>{total.toLocaleString("tr-TR")} kart · Satışta kart değerinin %85’ini geri alırsın.</p>
      </div>

      <section className="panel">
        <form className="market-filters" method="get">
          <LeagueClubSelect leagues={leagues} clubs={clubGroups} defaultLeague={filters.league ?? ""} defaultClub={filters.club ?? ""} />
          <div className="mf-wide">
            <Select id="country" label="Ülke" placeholder="Ülke (Hepsi)" defaultValue={filters.country ?? ""}
              options={countries.map((c) => ({ value: c, label: c }))} />
          </div>
          <div className="mf-wide">
            <Select id="position" label="Pozisyon" placeholder="Pozisyon (Hepsi)" defaultValue={filters.position ?? ""}
              options={COLLECTION_POSITIONS.map((p) => ({ value: p, label: p }))} />
          </div>
          <div className="mf-wide">
            <Select id="category" label="Kart türü" placeholder="Kart türü (Hepsi)" defaultValue={filters.category ?? ""}
              options={COLLECTION_CATEGORIES.map((c) => ({ value: c, label: CATEGORY_LABELS[c] ?? c }))} />
          </div>
          <div className="mf-wide">
            <Field id="q" label="Oyuncu ara" placeholder="Oyuncu ara…" defaultValue={filters.q} autoComplete="off" maxLength={40} />
          </div>
          <div className="mf-num">
            <Field id="ovrMin" label="En düşük OVR" placeholder="Min OVR" type="number" inputMode="numeric" min={1} max={99} defaultValue={filters.ovrMin ?? ""} />
          </div>
          <div className="mf-num">
            <Field id="ovrMax" label="En yüksek OVR" placeholder="Max OVR" type="number" inputMode="numeric" min={1} max={99} defaultValue={filters.ovrMax ?? ""} />
          </div>
          <div className="mf-num">
            <Field id="priceMin" label="En düşük fiyat" placeholder="Min fiyat" type="number" inputMode="numeric" min={0} defaultValue={filters.priceMin ?? ""} />
          </div>
          <div className="mf-num">
            <Field id="priceMax" label="En yüksek fiyat" placeholder="Max fiyat" type="number" inputMode="numeric" min={0} defaultValue={filters.priceMax ?? ""} />
          </div>
          <div className="mf-actions">
            <Button variant="primary" type="submit">Filtrele</Button>
            {filtered ? <Link className="btn btn-secondary" href="/market">Temizle</Link> : null}
          </div>
        </form>
      </section>

      {items.length === 0 ? (
        <section className="panel">
          <EmptyState icon="market" title="Eşleşen kart yok" description="Filtreleri değiştirip tekrar dene." />
        </section>
      ) : (
        <>
          <div className="card-grid">
            {items.map(({ card, price, owned }) => {
              const view = toCardViewData(card);
              return (
              <div key={card.id} className="card-slot market-slot">
                <PlayerCard attributes={view.attributes} card={view} />
                {owned > 0 ? <span className="card-count" title={`Sende ${owned} adet var`}>×{owned}</span> : null}
                <BuyCardButton cardId={card.id} price={price} canAfford={user.coins >= price} />
              </div>
              );
            })}
          </div>
          <Pagination
            page={page}
            pageCount={pageCount}
            prevHref={`/market${marketQueryString(filters, page - 1)}`}
            nextHref={`/market${marketQueryString(filters, page + 1)}`}
          />
        </>
      )}
    </>
  );
}
