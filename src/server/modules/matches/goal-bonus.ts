// Pays the friend-match goal bonus into the ledger. Server only; the caller's transaction already locked the player.
import type { Prisma } from "@prisma/client";
import { applyCoinChange } from "@/server/modules/economy/service";
import { GOAL_BONUS } from "./reward-logic";

export async function payGoalBonus(tx: Prisma.TransactionClient, userId: string, goals: number, matchId: string): Promise<void> {
  if (goals > 0 && (await applyCoinChange(tx, userId, goals * GOAL_BONUS, "MATCH_REWARD", `goals:${matchId}`)) === null) {
    throw new Error("Goal bonus could not be paid");
  }
}
