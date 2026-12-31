import { NewYearGift } from "@/components/dashboard/NewYearGift";
import { END, START, giftRows } from "@/server/modules/packs/new-year";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { prisma } from "@/server/db/client";
import { getCurrentUser } from "@/server/modules/auth/current-user";
import { readBetPanel } from "@/server/modules/bets/service";
import { getClaimStatuses } from "@/server/modules/claims/service";
import { CLAIM_CONFIG } from "@/server/modules/claims/claim-rules";
import { getDailyTasks, getWeeklyTasks } from "@/server/modules/tasks/service";
import { getSquad } from "@/server/modules/squad/service";
import { DEFAULT_FORMATION, STARTER_COUNT, formationLayout, getFormation } from "@/server/modules/squad/formations";
import { positionFit } from "@/server/modules/squad/position-fit";
import { toCardViewData } from "@/components/cards/card-adapter";
import { DashboardView } from "@/components/dashboard/DashboardView";
import type { ClaimInfo } from "@/components/claims/ClaimPanel";
import { teamChemistry } from "@/lib/chemistry";
import { getLearnedPositions } from "@/server/modules/positions/service";
import { withLearnedPositions } from "@/server/modules/positions/position-logic";
import { starterAverage } from "@/server/modules/squad/squad-logic";

export const metadata: Metadata = { title: "Ana sayfa" };

// Always fresh: claim timers change with every claim.
export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  const now = Date.now();
  const sources = giftRows(user.id, now).map(row => row.source);
  const [cards, status, tasks, squad, weekly, bets, received] = await Promise.all([
    prisma.userCard.count({ where: { ownerId: user.id } }),
    getClaimStatuses(user.id),
    getDailyTasks(user.id),
    getSquad(user.id),
    getWeeklyTasks(user.id),
    readBetPanel(user.id).catch(() => null),
    sources.length ? prisma.unopenedPack.count({ where: { userId: user.id, source: { in: sources } } }) : 0,
  ]);

  const starterOvrs = squad.slots.slice(0, STARTER_COUNT).flatMap((s) => (s ? [s.card.ovr] : []));
  const rating = starterAverage(starterOvrs);

  const claims: ClaimInfo[] = [
    { kind: "hourly", title: "Saatlik ödül", text: `Saatte bir ${CLAIM_CONFIG.hourly.cardCount} kart`, remainingMs: status.hourly.ready ? 0 : status.hourly.remainingMs },
    { kind: "bulk", title: "12 saatlik ödül", text: `12 saatte bir ${CLAIM_CONFIG.bulk.cardCount} kart`, remainingMs: status.bulk.ready ? 0 : status.bulk.remainingMs },
  ];

  const layout = formationLayout(getFormation(squad.formation) ?? getFormation(DEFAULT_FORMATION)!);
  // Same chemistry as the Team page: learned positions count.
  const learned = await getLearnedPositions(user.id, squad.slots.flatMap((c) => (c ? [c.card.id] : [])));
  const chemistry = teamChemistry(
    layout.map((l) => {
      const slot = squad.slots[l.index];
      if (!slot) return { index: l.index, x: l.x, y: l.y, entry: null };
      const card = withLearnedPositions(slot.card, learned);
      const data = toCardViewData(card);
      return { index: l.index, x: l.x, y: l.y, entry: { card: data, fit: positionFit(card.positions, data.active_positions ?? [], l.position) } };
    }),
  );

  return (
    <>
      {now >= START - 86400000 && now < END && (
        <NewYearGift now={now} start={START} end={END} claimed={received === sources.length} />
      )}
      <DashboardView
        userId={user.id}
        displayName={user.displayName}
        clubName={user.clubName}
        clubLogo={user.clubLogo}
        coins={user.coins}
        cards={cards}
        rating={rating}
        chemistry={chemistry.total}
        starters={starterOvrs.length}
        formation={squad.formation}
        claims={claims}
        tasks={tasks}
        weekly={weekly}
        bets={bets}
      />
    </>
  );
}
