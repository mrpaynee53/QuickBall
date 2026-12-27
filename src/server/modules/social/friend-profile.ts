// Read-only profile of an accepted friend: club, squad and each card's match record. Server only.
// Nothing private is returned (no user id, coins, copy ids or the rest of the collection).
import { toCardViewData } from "@/server/modules/cards/card-attributes";
import { prisma } from "@/server/db/client";
import { listHistory } from "@/server/modules/matches/service";
import { EMPTY_STAT, getPlayerStats } from "@/server/modules/matches/player-stats";
import { withLearnedPositions } from "@/server/modules/positions/position-logic";
import { getLearnedPositions } from "@/server/modules/positions/service";
import { DEFAULT_FORMATION, STARTER_COUNT, formationLayout, getFormation } from "@/server/modules/squad/formations";
import { positionFit } from "@/server/modules/squad/position-fit";
import { getSquad } from "@/server/modules/squad/service";
import { starterAverage } from "@/server/modules/squad/squad-logic";
import { pairKey } from "./social-logic";

/** Null when the player does not exist OR is not an accepted friend: the two look the same from outside. */
export async function getFriendProfile(viewerId: string, username: string) {
  const friend = await prisma.user.findUnique({
    where: { username },
    select: { id: true, username: true, displayName: true, clubName: true, clubLogo: true },
  });
  if (!friend) return null;
  const friendship = await prisma.friendship.findUnique({
    where: { pairKey: pairKey(viewerId, friend.id) },
    select: { status: true },
  });
  if (friendship?.status !== "ACCEPTED") return null;

  const squad = await getSquad(friend.id);
  const formation = getFormation(squad.formation) ?? getFormation(DEFAULT_FORMATION)!;
  const cardIds = squad.slots.flatMap((s) => (s ? [s.card.id] : []));
  const [learned, stats] = await Promise.all([getLearnedPositions(friend.id, cardIds), getPlayerStats(friend.id, cardIds)]);

  const view = (index: number) => {
    const s = squad.slots[index];
    if (!s) return null;
    const card = withLearnedPositions(s.card, learned);
    return { card: toCardViewData(card), positions: card.positions, stat: stats.get(card.id) ?? EMPTY_STAT };
  };

  const pitch = formationLayout(formation).map((l) => {
    const v = view(l.index);
    return { ...l, entry: v ? { ...v, fit: positionFit(v.positions, v.card.active_positions ?? [], l.position) } : null };
  });
  const bench = squad.slots.slice(STARTER_COUNT).flatMap((_, i) => view(STARTER_COUNT + i) ?? []);
  const starterOvrs = pitch.flatMap((p) => (p.entry ? [p.entry.card.ovr] : []));

  const history = await listHistory(viewerId, friend.username);

  return {
    history,
    username: friend.username,
    displayName: friend.displayName,
    clubName: friend.clubName,
    clubLogo: friend.clubLogo,
    formation: formation.id,
    pitch,
    bench,
    average: starterAverage(starterOvrs),
    filled: starterOvrs.length,
  };
}

export type FriendProfile = NonNullable<Awaited<ReturnType<typeof getFriendProfile>>>;
