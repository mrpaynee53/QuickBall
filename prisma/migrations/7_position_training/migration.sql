-- AlterEnum
ALTER TYPE "CoinTransactionType" ADD VALUE 'POSITION_TRAINING';

-- CreateTable
CREATE TABLE "LearnedPosition" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "cardId" TEXT NOT NULL,
    "position" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "LearnedPosition_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "LearnedPosition_userId_cardId_position_key" ON "LearnedPosition"("userId", "cardId", "position");

-- CreateIndex
CREATE INDEX "LearnedPosition_userId_cardId_idx" ON "LearnedPosition"("userId", "cardId");

-- AddForeignKey
ALTER TABLE "LearnedPosition" ADD CONSTRAINT "LearnedPosition_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "LearnedPosition" ADD CONSTRAINT "LearnedPosition_cardId_fkey" FOREIGN KEY ("cardId") REFERENCES "Card"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
