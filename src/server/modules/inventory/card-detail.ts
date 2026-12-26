// What the card detail window shows besides the card itself: copies, match record and position training. Read only.
import { prisma } from "@/server/db/client";
import { EMPTY_STAT, getPlayerStats, type CardStat } from "@/server/modules/matches/player-stats";
import { POSITION_TRAINING_PRICE, learnablePositions } from "@/server/modules/positions/position-logic";
import { getLearnedPositions } from "@/server/modules/positions/service";

export type CardDetail = {
  copies: number;
  /** Rating of the copy that "Sat" would sell. */
  sellOvr: number;
  /** The card's own positions followed by the ones the player learned. */
  positions: string[];
  stat: CardStat;
  learned: string[];
  learnable: string[];
  price: number;
};

/** Null when the player does not own the card (nobody can look at other players' records). */
export async function getCardDetail(userId: string, cardId: string): Promise<CardDetail | null> {
  const copies = await prisma.userCard.count({ where: { ownerId: userId, cardId } });
  if (copies === 0) return null;
  const card = await prisma.card.findUnique({ where: { id: cardId }, select: { positions: true, ovr: true } });
  if (!card) return null;
  const [stats, learnedByCard] = await Promise.all([getPlayerStats(userId, [cardId]), getLearnedPositions(userId, [cardId])]);
  const learned = learnedByCard.get(cardId) ?? [];
  const sold = await prisma.userCard.findFirst({ where: { ownerId: userId, cardId }, orderBy: { upgrade: "asc" }, select: { upgrade: true } });
  const spare = await prisma.userCard.findFirst({ where: { ownerId: userId, cardId, squadSlot: null }, orderBy: { upgrade: "asc" }, select: { upgrade: true } });
  return {
    sellOvr: card.ovr + ((spare ?? sold)?.upgrade ?? 0),
    copies,
    positions: [...new Set([...card.positions, ...learned])],
    stat: stats.get(cardId) ?? EMPTY_STAT,
    learned,
    learnable: learnablePositions(card.positions, learned),
    price: POSITION_TRAINING_PRICE,
  };
}
