ALTER TABLE "Score" ADD COLUMN "ownerId" INTEGER;
CREATE INDEX "Score_ownerId_idx" ON "Score"("ownerId");
ALTER TABLE "Score" ADD CONSTRAINT "Score_ownerId_fkey" FOREIGN KEY ("ownerId") REFERENCES "User"("id") ON DELETE NO ACTION ON UPDATE CASCADE;
