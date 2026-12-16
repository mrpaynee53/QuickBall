-- CreateTable
CREATE TABLE "Squad" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "formation" TEXT NOT NULL DEFAULT '4-3-3',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Squad_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SquadSlot" (
    "id" TEXT NOT NULL,
    "squadId" TEXT NOT NULL,
    "slotIndex" INTEGER NOT NULL,
    "userCardId" TEXT NOT NULL,
    "cardId" TEXT NOT NULL,

    CONSTRAINT "SquadSlot_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "Squad_userId_key" ON "Squad"("userId");

-- CreateIndex
CREATE UNIQUE INDEX "SquadSlot_userCardId_key" ON "SquadSlot"("userCardId");

-- CreateIndex
CREATE UNIQUE INDEX "SquadSlot_squadId_slotIndex_key" ON "SquadSlot"("squadId", "slotIndex");

-- CreateIndex
CREATE UNIQUE INDEX "SquadSlot_squadId_cardId_key" ON "SquadSlot"("squadId", "cardId");

-- AddForeignKey
ALTER TABLE "Squad" ADD CONSTRAINT "Squad_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SquadSlot" ADD CONSTRAINT "SquadSlot_squadId_fkey" FOREIGN KEY ("squadId") REFERENCES "Squad"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SquadSlot" ADD CONSTRAINT "SquadSlot_userCardId_fkey" FOREIGN KEY ("userCardId") REFERENCES "UserCard"("id") ON DELETE CASCADE ON UPDATE CASCADE;
