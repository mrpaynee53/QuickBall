-- AlterEnum
ALTER TYPE "CoinTransactionType" ADD VALUE 'MATCH_REWARD';

-- AlterTable
ALTER TABLE "Match" ADD COLUMN "homeReward" TEXT,
ADD COLUMN "awayReward" TEXT;

-- CreateTable
CREATE TABLE "UnopenedPack" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "pack" "PackType" NOT NULL,
    "source" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "openedAt" TIMESTAMP(3),

    CONSTRAINT "UnopenedPack_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "UnopenedPack_userId_openedAt_idx" ON "UnopenedPack"("userId", "openedAt");

-- AddForeignKey
ALTER TABLE "UnopenedPack" ADD CONSTRAINT "UnopenedPack_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
