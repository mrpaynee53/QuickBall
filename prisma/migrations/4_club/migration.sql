ALTER TABLE "User" ADD COLUMN "clubName" TEXT, ADD COLUMN "clubKey" TEXT, ADD COLUMN "clubLogo" TEXT;
CREATE UNIQUE INDEX "User_clubKey_key" ON "User"("clubKey");
