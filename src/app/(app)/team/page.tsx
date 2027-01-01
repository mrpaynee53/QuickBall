import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { toCardViewData } from "@/server/modules/cards/card-attributes";
import { TeamBoard, type SlotView } from "@/components/team/TeamBoard";
import { getCurrentUser } from "@/server/modules/auth/current-user";
import { withLearnedPositions } from "@/server/modules/positions/position-logic";
import { getLearnedPositions } from "@/server/modules/positions/service";
import { BENCH_COUNT, FORMATIONS, STARTER_COUNT, formationLayout, getFormation, DEFAULT_FORMATION } from "@/server/modules/squad/formations";
import { positionFit } from "@/server/modules/squad/position-fit";
import { getSquad, listPickerCards } from "@/server/modules/squad/service";
import { starterAverage } from "@/server/modules/squad/squad-logic";

export const metadata: Metadata = { title: "Takım" };

// Always fresh: the squad changes with every edit and every sale.
export const dynamic = "force-dynamic";

export default async function TeamPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  const [squad, picker] = await Promise.all([
    getSquad(user.id),
    listPickerCards(user.id, { q: "", position: null, page: 1 }),
  ]);
  const formation = getFormation(squad.formation) ?? getFormation(DEFAULT_FORMATION)!;
  const layout = formationLayout(formation);
  // Positions the player learned count as real positions of the card (green frame, full chemistry).
  const learned = await getLearnedPositions(user.id, [
    ...squad.slots.flatMap((s) => (s ? [s.card.id] : [])),
    ...picker.items.map(item => item.card.id),
  ]);

  const view = (index: number) => {
    const s = squad.slots[index];
    if (!s) return null;
    const card = withLearnedPositions(s.card, learned);
    return { userCardId: s.userCardId, ovr: card.ovr, positions: card.positions, data: toCardViewData(card), number: s.number };
  };

  const pitch: SlotView[] = layout.map((l) => {
    const v = view(l.index);
    return {
      index: l.index,
      label: l.position,
      position: l.position,
      x: l.x,
      y: l.y,
      entry: v ? { userCardId: v.userCardId, card: v.data, number: v.number, fit: positionFit(v.positions, v.data.active_positions ?? [], l.position) } : null,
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
      entry: v ? { userCardId: v.userCardId, card: v.data, number: v.number, fit: null } : null,
    };
  });

  const starterOvrs = pitch.flatMap((p) => (p.entry ? [p.entry.card.ovr] : []));
  return (
    <>
      <TeamBoard
        clubName={user.clubName ?? "Takım"}
        clubLogo={user.clubLogo}
        formation={formation.id}
        formations={FORMATIONS.map((f) => f.id)}
        initialCards={{
          pageCount: picker.pageCount,
          items: picker.items.map(({ userCardId, card }) => ({
            userCardId, card: toCardViewData(withLearnedPositions(card, learned)),
          })),
        }}
        pitch={pitch}
        bench={bench}
        average={starterAverage(starterOvrs)}
        filled={starterOvrs.length}
      />
    </>
  );
}
