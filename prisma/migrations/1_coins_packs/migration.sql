-- CreateEnum
CREATE TYPE "CoinTransactionType" AS ENUM ('STARTING_BALANCE', 'PACK_PURCHASE', 'CARD_SALE');

-- CreateEnum
CREATE TYPE "PackType" AS ENUM ('GOLD', 'SPECIAL', 'ICONS');

-- CreateEnum
CREATE TYPE "PackOpeningStatus" AS ENUM ('PENDING', 'KEPT', 'SOLD');

-- AlterTable
ALTER TABLE "User" ADD COLUMN     "coins" INTEGER NOT NULL DEFAULT 0;

-- CreateTable
CREATE TABLE "CoinTransaction" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "amount" INTEGER NOT NULL,
    "balanceAfter" INTEGER NOT NULL,
    "type" "CoinTransactionType" NOT NULL,
    "reference" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "CoinTransaction_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PackOpening" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "pack" "PackType" NOT NULL,
    "cardId" TEXT NOT NULL,
    "price" INTEGER NOT NULL,
    "status" "PackOpeningStatus" NOT NULL DEFAULT 'PENDING',
    "idempotencyKey" TEXT NOT NULL,
    "userCardId" TEXT,
    "sellPayout" INTEGER,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "resolvedAt" TIMESTAMP(3),

    CONSTRAINT "PackOpening_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "CoinTransaction_userId_createdAt_idx" ON "CoinTransaction"("userId", "createdAt");

-- CreateIndex
CREATE INDEX "PackOpening_userId_status_idx" ON "PackOpening"("userId", "status");

-- CreateIndex
CREATE UNIQUE INDEX "PackOpening_userId_idempotencyKey_key" ON "PackOpening"("userId", "idempotencyKey");

-- AddForeignKey
ALTER TABLE "CoinTransaction" ADD CONSTRAINT "CoinTransaction_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PackOpening" ADD CONSTRAINT "PackOpening_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PackOpening" ADD CONSTRAINT "PackOpening_cardId_fkey" FOREIGN KEY ("cardId") REFERENCES "Card"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- Starting balance for the players who already exist (owner decision: every account gets 100,000 coins).
-- New accounts get it from the register code. Each grant is written to the ledger.
UPDATE "User" SET "coins" = 100000;

INSERT INTO "CoinTransaction" ("id", "userId", "amount", "balanceAfter", "type", "reference")
SELECT gen_random_uuid()::text, "id", 100000, 100000, 'STARTING_BALANCE', 'migration:1_coins_packs'
FROM "User";
