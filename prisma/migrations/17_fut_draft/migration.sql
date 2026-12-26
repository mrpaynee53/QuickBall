ALTER TYPE "CoinTransactionType" ADD VALUE 'DRAFT_ENTRY';
ALTER TYPE "CoinTransactionType" ADD VALUE 'DRAFT_REWARD';

CREATE TABLE "DraftRun" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "status" TEXT NOT NULL,
    "formations" TEXT[],
    "formation" TEXT,
    "picks" JSONB NOT NULL,
    "options" TEXT[],
    "wins" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "endedAt" TIMESTAMP(3),
    CONSTRAINT "DraftRun_pkey" PRIMARY KEY ("id")
);
CREATE INDEX "DraftRun_userId_createdAt_idx" ON "DraftRun"("userId", "createdAt");
ALTER TABLE "DraftRun" ADD CONSTRAINT "DraftRun_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

CREATE TABLE "DraftMatch" (
    "id" TEXT NOT NULL,
    "runId" TEXT NOT NULL,
    "round" INTEGER NOT NULL,
    "seed" TEXT NOT NULL,
    "data" JSONB NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "DraftMatch_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "DraftMatch_runId_round_key" ON "DraftMatch"("runId", "round");
ALTER TABLE "DraftMatch" ADD CONSTRAINT "DraftMatch_runId_fkey" FOREIGN KEY ("runId") REFERENCES "DraftRun"("id") ON DELETE CASCADE ON UPDATE CASCADE;
