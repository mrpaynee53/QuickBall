import type { Prisma } from "@prisma/client";
import { prisma } from "@/server/db/client";
import { sortByUpgradedOvr } from "@/server/modules/upgrades/upgrade-logic";
import { PAGE_SIZE, type CollectionFilters } from "./collection-query";

function cardWhere(f: CollectionFilters): Prisma.CardWhereInput {
  const where: Prisma.CardWhereInput = {};
  if (f.q) where.normName = { contains: f.q };
  if (f.category) where.category = f.category;
  if (f.position) where.positions = { has: f.position };
  if (f.country) where.country = f.country;
  if (f.club) where.club = f.club;
  if (f.ovrMin !== null || f.ovrMax !== null) {
    where.ovr = { ...(f.ovrMin !== null ? { gte: f.ovrMin } : {}), ...(f.ovrMax !== null ? { lte: f.ovrMax } : {}) };
  }
  return where;
}

/**
 * One page of the distinct cards this user owns, each with how many copies they have.
 * Sorted by the upgraded OVR (high first), then name. Upgrades live on the copies, so the order is built here before paging.
 */
export async function listCollection(ownerId: string, f: CollectionFilters) {
  const cardFilter = cardWhere(f);
  const where: Prisma.CardWhereInput = { ...cardFilter, owners: { some: { ownerId } } };
  const [total, copies] = await Promise.all([
    prisma.card.count({ where }),
    prisma.userCard.count({ where: { ownerId, card: { is: cardFilter } } }),
  ]);
  const pageCount = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const page = Math.min(f.page, pageCount);
  const all = await prisma.card.findMany({
    where,
    select: { id: true, ovr: true, playerName: true, owners: { where: { ownerId }, select: { upgrade: true } } },
  });
  const ids = sortByUpgradedOvr(all).slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE).map((c) => c.id);
  const found = await prisma.card.findMany({
    where: { id: { in: ids } },
    select: {
      id: true, playerName: true, category: true, isHolo: true, ovr: true,
      positions: true, country: true, club: true, league: true, imageUrl: true,
      owners: { where: { ownerId }, select: { upgrade: true, squadSlot: { select: { id: true } } } },
    },
  });
  const rows = ids.flatMap((id) => found.filter((c) => c.id === id));
  const items = rows.map(({ owners, ...card }) => {
    // Shown: the best copy. Sold first: a copy outside the squad with the fewest upgrades (same order as sell-service).
    const spare = owners.filter((o) => !o.squadSlot);
    return {
      card,
      count: owners.length,
      upgrade: Math.max(0, ...owners.map((o) => o.upgrade)),
      sellUpgrade: Math.min(...(spare.length ? spare : owners).map((o) => o.upgrade)),
    };
  });
  return { items, total, copies, page, pageCount };
}

/** Countries and clubs that appear in this user's collection (for the filter dropdowns). */
export async function getCollectionFilterOptions(ownerId: string) {
  const owned = { owners: { some: { ownerId } } };
  const [countries, clubs] = await Promise.all([
    prisma.card.groupBy({ by: ["country"], where: { ...owned, country: { not: null } }, orderBy: { country: "asc" } }),
    prisma.card.groupBy({ by: ["club"], where: { ...owned, club: { not: null } }, orderBy: { club: "asc" } }),
  ]);
  return {
    countries: countries.map((c) => c.country).filter((c): c is string => c !== null && !["Unknown", "Unlisted"].includes(c)),
    clubs: clubs.map((c) => c.club).filter((c): c is string => c !== null && !["Unknown", "Unlisted"].includes(c)),
  };
}
