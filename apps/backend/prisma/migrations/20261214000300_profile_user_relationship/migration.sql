ALTER TABLE "PersonalStat" ALTER COLUMN "profileKey" DROP NOT NULL;
ALTER TABLE "PersonalStat" ADD COLUMN "userId" INTEGER;
CREATE UNIQUE INDEX "PersonalStat_userId_gameId_key" ON "PersonalStat"("userId", "gameId");
ALTER TABLE "PersonalStat" ADD CONSTRAINT "PersonalStat_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE NO ACTION ON UPDATE CASCADE;
-- Only verified app users with matching Clerk IDs can receive existing personal rows.
UPDATE "PersonalStat" AS stat SET "userId" = app_user."id" FROM "User" AS app_user WHERE stat."profileKey" = app_user."clerkId";
