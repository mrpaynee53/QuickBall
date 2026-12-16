import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { toCardViewData } from "@/components/cards/card-adapter";
import { ClubBadge } from "@/components/club/ClubBadge";
import { TeamBoard, type SlotView } from "@/components/team/TeamBoard";
import { getCurrentUser } from "@/server/modules/auth/current-user";
import { BENCH_COUNT, FORMATIONS, STARTER_COUNT, formationLayout, getFormation, DEFAULT_FORMATION } from "@/server/modules/squad/formations";
import { positionFit } from "@/server/modules/squad/position-fit";
import { getSquad } from "@/server/modules/squad/service";
import { starterAverage } from "@/server/modules/squad/squad-logic";

export const metadata: Metadata = { title: "Takım" };

// Always fresh: the squad changes with every edit and every sale.
export const dynamic = "force-dynamic";

export default async function TeamPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  const squad = await getSquad(user.id);
  const formation = getFormation(squad.formation) ?? getFormation(DEFAULT_FORMATION)!;
  const layout = formationLayout(formation);

  const view = (index: number) => {
    const s = squad.slots[index];
    return s ? { userCardId: s.userCardId, ovr: s.card.ovr, positions: s.card.positions, data: toCardViewData(s.card) } : null;
  };

  const pitch: SlotView[] = layout.map((l) => {
    const v = view(l.index);
    return {
      index: l.index,
      label: l.position,
      position: l.position,
      x: l.x,
      y: l.y,
      entry: v ? { userCardId: v.userCardId, card: v.data, fit: positionFit(v.positions, [], l.position) } : null,
    };
  });
  const bench: SlotView[] = Array.from({ length: BENCH_COUNT }, (_, i) => {
    const index = STARTER_COUNT + i;
    const v = view(index);
    return {
      index,
      label: `Yedek ${i + 1}`,
      position: null,
      x: 0,
      y: 0,
      entry: v ? { userCardId: v.userCardId, card: v.data, fit: null } : null,
    };
  });

  const starterOvrs = pitch.flatMap((p) => (p.entry ? [p.entry.card.ovr] : []));
  return (
    <>
      <div className="club-head">
        <ClubBadge logo={user.clubLogo} size={64} />
        <div className="page-head">
          <h1>{user.clubName}</h1>
          <p>İlk 11'ini ve 5 yedeğini kur. Bir yuvaya dokun, kartını seç.</p>
        </div>
      </div>
      <TeamBoard
        formation={formation.id}
        formations={FORMATIONS.map((f) => f.id)}
        pitch={pitch}
        bench={bench}
        average={starterAverage(starterOvrs)}
        filled={starterOvrs.length}
      />
    </>
  );
}
