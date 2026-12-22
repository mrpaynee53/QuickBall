ALTER TABLE "Match" ADD COLUMN "homeReady" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN "awayReady" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN "kickoffAt" TIMESTAMP(3);
UPDATE "Match" SET "kickoffAt" = "playedAt" WHERE "status" = 'PLAYED';

CREATE TABLE "Message" (
    "id" TEXT NOT NULL,
    "senderId" TEXT NOT NULL,
    "recipientId" TEXT NOT NULL,
    "body" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "readAt" TIMESTAMP(3),
    CONSTRAINT "Message_pkey" PRIMARY KEY ("id")
);
CREATE INDEX "Message_recipientId_readAt_idx" ON "Message"("recipientId", "readAt");
CREATE INDEX "Message_senderId_recipientId_createdAt_idx" ON "Message"("senderId", "recipientId", "createdAt");
ALTER TABLE "Message" ADD CONSTRAINT "Message_senderId_fkey" FOREIGN KEY ("senderId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "Message" ADD CONSTRAINT "Message_recipientId_fkey" FOREIGN KEY ("recipientId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
