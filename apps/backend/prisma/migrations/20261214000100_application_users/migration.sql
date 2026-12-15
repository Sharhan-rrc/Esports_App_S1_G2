CREATE TABLE "User" ("id" SERIAL NOT NULL, "clerkId" TEXT NOT NULL, CONSTRAINT "User_pkey" PRIMARY KEY ("id"));
CREATE UNIQUE INDEX "User_clerkId_key" ON "User"("clerkId");
