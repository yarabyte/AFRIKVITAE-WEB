/**
 * Adapte une offre + un candidat au scoreCandidate de matching.service.
 */

import type { Prisma } from "@/generated/prisma/client";
import {
  scoreCandidate,
  type MatchingCriteria,
  type MatchingWeights,
  type MatchResult,
} from "@/server/services/matching.service";
import type { LoadedCandidate } from "@/server/services/recruiter-helpers";
import { toMatchingCandidate } from "@/server/services/recruiter-helpers";

export type OfferForMatching = {
  domainId: string | null;
  experienceMin: number;
  experienceMax: number | null;
  countryId: string | null;
  cityId: string | null;
  skills: Array<{ skillId: string; isMandatory: boolean }>;
  languages: Array<{ languageId: string; isMandatory: boolean }>;
};

export function offerToCriteria(offer: OfferForMatching): MatchingCriteria {
  const skillIds = offer.skills.map((s) => s.skillId);
  const languageIds = offer.languages.map((l) => l.languageId);
  const mandatory: MatchingCriteria["mandatory"] = [];
  if (offer.domainId) mandatory.push("domain");
  if (offer.skills.some((s) => s.isMandatory)) mandatory.push("skills");
  if (offer.languages.some((l) => l.isMandatory)) mandatory.push("languages");

  return {
    domainId: offer.domainId,
    skillIds,
    experienceMin: offer.experienceMin,
    experienceMax: offer.experienceMax,
    countryId: offer.countryId,
    cityId: offer.cityId,
    languageIds,
    mandatory: mandatory.length > 0 ? mandatory : undefined,
  };
}

export function scoreCandidateAgainstOffer(
  candidate: LoadedCandidate,
  offer: OfferForMatching,
  weights: MatchingWeights,
): MatchResult {
  return scoreCandidate(toMatchingCandidate(candidate), offerToCriteria(offer), weights);
}

export const offerIncludeForMatching = {
  skills: { select: { skillId: true, isMandatory: true } },
  languages: { select: { languageId: true, isMandatory: true } },
} satisfies Prisma.OfferInclude;

export function publishedAgoFr(publishedAt: Date | null): string | null {
  if (!publishedAt) return null;
  const days = Math.floor((Date.now() - publishedAt.getTime()) / (24 * 60 * 60 * 1000));
  if (days <= 0) return "Publiée aujourd'hui";
  if (days === 1) return "Publiée il y a 1 j";
  return `Publiée il y a ${days} j`;
}

export function excerptOf(description: string, max = 160): string {
  const trimmed = description.trim().replace(/\s+/g, " ");
  if (trimmed.length <= max) return trimmed;
  return `${trimmed.slice(0, max - 1)}…`;
}

export function daysUntil(date: Date | null): number | null {
  if (!date) return null;
  return Math.ceil((date.getTime() - Date.now()) / (24 * 60 * 60 * 1000));
}
