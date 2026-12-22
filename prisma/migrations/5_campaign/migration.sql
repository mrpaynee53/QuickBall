-- AlterEnum
ALTER TYPE "CoinTransactionType" ADD VALUE 'CAMPAIGN_REWARD';

-- CreateEnum
CREATE TYPE "CampaignResult" AS ENUM ('WIN', 'DRAW', 'LOSS');

-- CreateTable
CREATE TABLE "CampaignMatch" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "level" INTEGER NOT NULL,
    "seed" TEXT NOT NULL,
    "result" "CampaignResult" NOT NULL,
    "userGoals" INTEGER NOT NULL,
    "botGoals" INTEGER NOT NULL,
    "events" JSONB NOT NULL,
    "stats" JSONB NOT NULL,
    "lineups" JSONB NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "CampaignMatch_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "CampaignClear" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "level" INTEGER NOT NULL,
    "matchId" TEXT NOT NULL,
    "coins" INTEGER NOT NULL,
    "rewardCardId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "CampaignClear_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "CampaignMatch_userId_level_createdAt_idx" ON "CampaignMatch"("userId", "level", "createdAt");

-- CreateIndex
CREATE UNIQUE INDEX "CampaignClear_userId_level_key" ON "CampaignClear"("userId", "level");

-- AddForeignKey
ALTER TABLE "CampaignMatch" ADD CONSTRAINT "CampaignMatch_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CampaignClear" ADD CONSTRAINT "CampaignClear_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
