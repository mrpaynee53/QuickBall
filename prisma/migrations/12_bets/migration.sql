ALTER TYPE "CoinTransactionType" ADD VALUE 'BET_STAKE';
ALTER TYPE "CoinTransactionType" ADD VALUE 'BET_PAYOUT';
ALTER TABLE "Match" ADD COLUMN "oddsHome" INTEGER, ADD COLUMN "oddsDraw" INTEGER, ADD COLUMN "oddsAway" INTEGER;

CREATE TABLE "Bet" (
    "id" TEXT NOT NULL,
    "matchId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "pick" TEXT NOT NULL,
    "stake" INTEGER NOT NULL,
    "odds" INTEGER NOT NULL,
    "payout" INTEGER,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "settledAt" TIMESTAMP(3),
    CONSTRAINT "Bet_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "Bet_matchId_userId_key" ON "Bet"("matchId", "userId");
CREATE INDEX "Bet_userId_settledAt_idx" ON "Bet"("userId", "settledAt");
ALTER TABLE "Bet" ADD CONSTRAINT "Bet_matchId_fkey" FOREIGN KEY ("matchId") REFERENCES "Match"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "Bet" ADD CONSTRAINT "Bet_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
