import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/server/modules/auth/current-user";
import { isDevGrantUser } from "@/server/modules/inventory/dev-grant-logic";
import { getCollectionFilterOptions, listCollection } from "@/server/modules/inventory/service";
import {
  COLLECTION_CATEGORIES,
  COLLECTION_POSITIONS,
  hasActiveFilters,
  parseCollectionQuery,
  toQueryString,
  type RawParams,
} from "@/server/modules/inventory/collection-query";
import { EMPTY_STAT, getPlayerStats } from "@/server/modules/matches/player-stats";
import { PlayerCard } from "@/components/cards/PlayerCard";
import { toCardViewData } from "@/components/cards/card-adapter";
import { DevGrantPanel } from "@/components/collection/DevGrantPanel";
import { SellCardButton } from "@/components/collection/SellCardButton";
import { BulkSell } from "@/components/collection/BulkSell";
import { sellValueOrNull } from "@/server/modules/economy/economy-logic";
import { Pagination } from "@/components/collection/Pagination";
import { Button } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { Field } from "@/components/ui/Field";
import { formatCoins } from "@/lib/format";
import { Select } from "@/components/ui/Select";

export const metadata: Metadata = { title: "Koleksiyon" };

const CATEGORY_LABELS: Record<string, string> = {
  BRONZE: "Bronze",
  SILVER: "Silver",
  GOLD: "Gold",
  TOTW: "TOTW",
  THUNDERSTRUCK: "Thunderstruck",
  UCL: "UCL",
  ICON: "Icon",
};

export default async function CollectionPage({ searchParams }: { searchParams: Promise<RawParams> }) {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  const filters = parseCollectionQuery(await searchParams);
  const filtered = hasActiveFilters(filters);
  const [result, options] = await Promise.all([
    listCollection(user.id, filters),
    getCollectionFilterOptions(user.id),
  ]);
  const { items, total, copies, page, pageCount } = result;
  const stats = await getPlayerStats(user.id, items.map((i) => i.card.id));
  const ownsNothing = total === 0 && !filtered;
  const showDevGrant = isDevGrantUser(user.username, process.env.DEV_GRANT_USERNAME); // TEMPORARY test tool

  return (
    <>
      <div className="page-head">
        <h1>Koleksiyon</h1>
        <p>{ownsNothing ? "Sahip olduğun tüm kartlar burada görünecek." : `${total} farklı kart${copies > total ? ` · toplam ${copies} adet` : ""}`}</p>
      </div>

      {showDevGrant ? <DevGrantPanel /> : null}

      {ownsNothing ? (
        <section className="panel">
          <EmptyState
            icon="collection"
            title="Henüz kartın yok"
            description="Packs sayfasından paket açarak kart kazanabilirsin."
          />
        </section>
      ) : (
        <>
          <details className="panel filter-bar">
            <summary>Filtreler{filtered ? " · açık" : ""}</summary>
            <form className="filters" method="get">
              <Field id="q" label="Oyuncu ara" defaultValue={filters.q} autoComplete="off" maxLength={40} />
              <Select
                id="category"
                label="Kart türü"
                placeholder="Hepsi"
                defaultValue={filters.category ?? ""}
                options={COLLECTION_CATEGORIES.map((c) => ({ value: c, label: CATEGORY_LABELS[c] ?? c }))}
              />
              <Select
                id="position"
                label="Pozisyon"
                placeholder="Hepsi"
                defaultValue={filters.position ?? ""}
                options={COLLECTION_POSITIONS.map((p) => ({ value: p, label: p }))}
              />
              <Select
                id="country"
                label="Ülke"
                placeholder="Hepsi"
                defaultValue={filters.country ?? ""}
                options={options.countries.map((c) => ({ value: c, label: c }))}
              />
              <Select
                id="club"
                label="Kulüp"
                placeholder="Hepsi"
                defaultValue={filters.club ?? ""}
                options={options.clubs.map((c) => ({ value: c, label: c }))}
              />
              <Field id="ovrMin" label="En düşük OVR" type="number" inputMode="numeric" min={1} max={99} defaultValue={filters.ovrMin ?? ""} />
              <Field id="ovrMax" label="En yüksek OVR" type="number" inputMode="numeric" min={1} max={99} defaultValue={filters.ovrMax ?? ""} />
              <div className="filters-actions">
                <Button variant="primary" type="submit">
                  Filtrele
                </Button>
                {filtered ? (
                  <Link className="btn btn-secondary" href="/collection">
                    Temizle
                  </Link>
                ) : null}
              </div>
            </form>
          </details>

          {items.length === 0 ? (
            <section className="panel">
              <EmptyState icon="collection" title="Eşleşen kart yok" description="Filtreleri değiştirip tekrar dene." />
            </section>
          ) : (
            <>
              <BulkSell
                items={items.map(({ card, count }) => {
                  const value = sellValueOrNull(card.ovr);
                  const stat = stats.get(card.id) ?? EMPTY_STAT;
                  return {
                    id: card.id,
                    count,
                    value,
                    details: [
                      ["Oyuncu", card.playerName],
                      ["Kart türü", CATEGORY_LABELS[card.category] ?? card.category],
                      ["OVR", String(card.ovr)],
                      ["Pozisyon", toCardViewData(card).positions_raw ?? "-"],
                      ["Ülke", toCardViewData(card).country ?? "-"],
                      ["Kulüp", toCardViewData(card).club ?? "-"],
                      ["Lig", toCardViewData(card).league ?? "-"],
                      ["Adet", String(count)],
                      ["Satış değeri", value !== null ? formatCoins(value) : "Satılamaz"],
                      ["Oynadığı maç", String(stat.matches)],
                      ["Gol", String(stat.goals)],
                      ["Asist", String(stat.assists)],
                      ["Sarı kart", String(stat.yellowCards)],
                      ["Kırmızı kart", String(stat.redCards)],
                    ] as [string, string][],
                    card: <PlayerCard card={toCardViewData(card)} />,
                    action: value !== null ? <SellCardButton cardId={card.id} payout={value} copies={count} /> : null,
                  };
                })}
              />
              <Pagination
                page={page}
                pageCount={pageCount}
                prevHref={`/collection${toQueryString(filters, page - 1)}`}
                nextHref={`/collection${toQueryString(filters, page + 1)}`}
              />
            </>
          )}
        </>
      )}
    </>
  );
}
