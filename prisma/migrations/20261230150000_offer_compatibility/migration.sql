-- CreateEnum
CREATE TYPE "OfferCompatibilityVerdict" AS ENUM ('RECOMMENDED', 'POSSIBLE', 'NOT_RECOMMENDED');

-- AlterTable
ALTER TABLE "CandidateProfile" ADD COLUMN "offerAiConsentAt" TIMESTAMP(3);

-- CreateTable
CREATE TABLE "OfferCompatibility" (
    "id" TEXT NOT NULL,
    "candidateId" TEXT NOT NULL,
    "offerId" TEXT NOT NULL,
    "inputHash" TEXT NOT NULL,
    "score" INTEGER NOT NULL,
    "verdict" "OfferCompatibilityVerdict" NOT NULL,
    "summary" TEXT NOT NULL,
    "strengths" JSONB NOT NULL,
    "gaps" JSONB NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "OfferCompatibility_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "OfferCompatibility_candidateId_offerId_key" ON "OfferCompatibility"("candidateId", "offerId");

-- CreateIndex
CREATE INDEX "OfferCompatibility_offerId_idx" ON "OfferCompatibility"("offerId");

-- AddForeignKey
ALTER TABLE "OfferCompatibility" ADD CONSTRAINT "OfferCompatibility_candidateId_fkey" FOREIGN KEY ("candidateId") REFERENCES "CandidateProfile"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "OfferCompatibility" ADD CONSTRAINT "OfferCompatibility_offerId_fkey" FOREIGN KEY ("offerId") REFERENCES "Offer"("id") ON DELETE CASCADE ON UPDATE CASCADE;
