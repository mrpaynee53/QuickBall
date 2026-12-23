// Turns a saved squad into a match team. Pure: unit-tested with node:test.
import { toCardViewData, type CardLike } from "../../../components/cards/card-adapter.ts";
import { teamChemistry, type ChemSlot } from "../../../lib/chemistry.ts";
import type { MatchPlayer, MatchTeam, Position } from "../../../engine/match/types.ts";
import { STARTER_COUNT, DEFAULT_FORMATION, formationLayout, getFormation } from "../squad/formations.ts";
import { FIT_PENALTY, positionFit } from "../squad/position-fit.ts";
import { chemistryBonus } from "./campaign-logic.ts";

/** One squad slot, index 0-15 (0-10 starters, 11-15 bench). */
export type SquadCopy = { userCardId: string; card: CardLike } | null;

export type UserTeamResult =
  | { ok: true; team: MatchTeam; chemistry: number }
  | { ok: false; error: string };

export function buildUserTeam(name: string, formationId: string, slots: readonly SquadCopy[]): UserTeamResult {
  const formation = getFormation(formationId) ?? getFormation(DEFAULT_FORMATION)!;
  const layout = formationLayout(formation);

  const chemSlots: ChemSlot[] = layout.map((l) => {
    const copy = slots[l.index];
    return {
      index: l.index,
      x: l.x,
      y: l.y,
      entry: copy ? { card: toCardViewData(copy.card), fit: positionFit(copy.card.positions, copy.card.learned ?? [], l.position) } : null,
    };
  });
  if (chemSlots.some((s) => !s.entry)) return { ok: false, error: "Maça çıkmak için ilk 11'i tamamlamalısın." };

  const chemistry = teamChemistry(chemSlots).total;
  const bonus = chemistryBonus(chemistry);
  const player = (copy: NonNullable<SquadCopy>, position: Position, penalty = 0): MatchPlayer => ({
    id: copy.userCardId,
    name: copy.card.playerName,
    position,
    rating: Math.max(1, Math.round((copy.card.ovr + bonus - penalty) * 10) / 10),
  });

  return {
    ok: true,
    chemistry,
    team: {
      name,
      starters: layout.map((l) => player(slots[l.index]!, l.position, FIT_PENALTY[chemSlots[l.index].entry!.fit!])),
      bench: slots.slice(STARTER_COUNT).flatMap((c) => (c ? [player(c, c.card.positions[0] as Position)] : [])),
    },
  };
}
