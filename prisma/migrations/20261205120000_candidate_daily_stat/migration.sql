-- CreateTable
CREATE TABLE "CandidateDailyStat" (
    "id" TEXT NOT NULL,
    "candidateId" TEXT NOT NULL,
    "date" DATE NOT NULL,
    "appearances" INTEGER NOT NULL DEFAULT 0,
    "views" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "CandidateDailyStat_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "CandidateDailyStat_candidateId_date_idx" ON "CandidateDailyStat"("candidateId", "date");

-- CreateIndex
CREATE UNIQUE INDEX "CandidateDailyStat_candidateId_date_key" ON "CandidateDailyStat"("candidateId", "date");

-- AddForeignKey
ALTER TABLE "CandidateDailyStat" ADD CONSTRAINT "CandidateDailyStat_candidateId_fkey" FOREIGN KEY ("candidateId") REFERENCES "CandidateProfile"("id") ON DELETE CASCADE ON UPDATE CASCADE;
