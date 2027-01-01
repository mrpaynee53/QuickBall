// Market: list every card that has a price, and buy one copy for its reference value. Server only.
// The coin change, the ledger row and the new UserCard happen in one transaction with the player's row locked.
import type { Prisma } from "@prisma/client";
import { prisma } from "@/server/db/client";
import { applyCoinChange, lockUser } from "@/server/modules/economy/service";
import { PAGE_SIZE } from "@/server/modules/inventory/collection-query";
import { KNOWN_CLUBS, clubsOfLeague, groupClubsByLeague, type LeagueId } from "@/server/modules/cards/club-leagues";
import { marketPrice, ovrsInPriceRange } from "./market-logic";
import { ratingWindow, rankedIds } from "./market-order";
import type { MarketFilters } from "./market-query";

type Result<T> = { ok: true; value: T } | { ok: false; error: string; status: number };

const CARD_SELECT = {
  id: true, playerName: true, category: true, isHolo: true, ovr: true,
  positions: true, country: true, club: true, league: true, imageUrl: true,
} as const;

function marketWhere(f: MarketFilters): Prisma.CardWhereInput {
  // Only cards with a defined price are for sale; the price range is turned into the OVRs that fit it.
  const and: Prisma.CardWhereInput[] = [{ ovr: { in: ovrsInPriceRange(f.priceMin, f.priceMax) } }];
  if (f.q) and.push({ normName: { contains: f.q } });
  if (f.category) and.push({ category: f.category });
  if (f.position) and.push({ positions: { has: f.position } });
  if (f.country) and.push({ country: f.country });
  if (f.club) {
    and.push({ club: f.club });
  } else if (f.league === "other") {
    and.push({ OR: [{ club: null }, { club: { notIn: [...KNOWN_CLUBS] } }] });
  } else if (f.league) {
    and.push({ club: { in: [...clubsOfLeague(f.league)] } });
  }
  if (f.ovrMin !== null) and.push({ ovr: { gte: f.ovrMin } });
  if (f.ovrMax !== null) and.push({ ovr: { lte: f.ovrMax } });
  return { AND: and };
}

/** Countries that appear on any card (for the Country dropdown). */
export async function getMarketCountries(): Promise<string[]> {
  const rows = await prisma.card.groupBy({ by: ["country"], where: { country: { not: null } }, orderBy: { country: "asc" } });
  return rows.map((r) => r.country).filter((c): c is string => c !== null && !["Unknown", "Unlisted"].includes(c));
}

/** The clubs that exist in the card data, grouped by league (for the League and Club dropdowns). */
export async function getMarketClubGroups(): Promise<Record<LeagueId, string[]>> {
  const rows = await prisma.card.groupBy({ by: ["club"], where: { club: { not: null } }, orderBy: { club: "asc" } });
  return groupClubsByLeague(rows.flatMap((r) => (r.club ? [r.club] : [])));
}

/** One page of market cards (best first) with how many copies the player already owns. Read only. */
export async function listMarket(userId: string, f: MarketFilters) {
  const where = marketWhere(f);
  const groups = await prisma.card.groupBy({
    by: ["ovr"], where, orderBy: { ovr: "desc" }, _count: { _all: true },
  });
  const { total, pageCount, page, ratings, localStart } = ratingWindow(groups, f.page, PAGE_SIZE);
  if (!total) return { items: [], total, page, pageCount };
  const candidates = await prisma.card.findMany({
    where: { AND: [where, { ovr: { in: ratings } }] },
    orderBy: [{ playerName: "asc" }, { id: "asc" }],
    select: { id: true, ovr: true, positions: true },
  });
  const ids = rankedIds(candidates, localStart, PAGE_SIZE);
  const rows = await prisma.card.findMany({
    where: { id: { in: ids } },
    select: { ...CARD_SELECT, _count: { select: { owners: { where: { ownerId: userId } } } } },
  });
  rows.sort((a, b) => ids.indexOf(a.id) - ids.indexOf(b.id));
  const items = rows.map(({ _count, ...card }) => ({ card, price: marketPrice(card.ovr) as number, owned: _count.owners }));
  return { items, total, page, pageCount };
}

/** Buys ONE copy of the card at its reference value. */
export async function buyCard(userId: string, cardId: string): Promise<Result<{ price: number; balance: number }>> {
  return prisma.$transaction(
    async (tx): Promise<Result<{ price: number; balance: number }>> => {
      await lockUser(tx, userId);
      const card = await tx.card.findUnique({ where: { id: cardId }, select: { id: true, ovr: true } });
      if (!card) return { ok: false, error: "Kart bulunamadı.", status: 404 };
      const price = marketPrice(card.ovr);
      if (price === null) return { ok: false, error: "Bu kart markette satılmıyor.", status: 400 };

      // Uses the existing PACK_PURCHASE ledger type (no schema change); reference "market:<cardId>" marks a market buy.
      const balance = await applyCoinChange(tx, userId, -price, "PACK_PURCHASE", `market:${card.id}`);
      if (balance === null) return { ok: false, error: "Yeterli coinin yok.", status: 402 };

      await tx.userCard.create({ data: { ownerId: userId, cardId: card.id } });
      return { ok: true, value: { price, balance } };
    },
    { timeout: 15_000 },
  );
}
