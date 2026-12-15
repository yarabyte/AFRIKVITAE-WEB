import type { z } from "zod";

import type { candidateOffersQuerySchema, PublicOfferDetail } from "@/schemas/offer";
import type { Viewer } from "@/server/auth/viewer";
import { prisma } from "@/server/db";
import { NotFoundError } from "@/server/http/errors";
import { getEntitlements, hasFeature } from "@/server/policies/entitlements";
import { DEFAULT_MATCHING_WEIGHTS, type MatchingWeights } from "@/server/services/matching.service";
import {
  excerptOf,
  publishedAgoFr,
  scoreCandidateAgainstOffer,
} from "@/server/services/offer-matching";
import { requireCandidateProfile } from "@/server/services/candidate-helpers";
import { loadCandidateById } from "@/server/services/recruiter-helpers";
import { getAppSetting } from "@/server/services/settings";

type CandidateOffersQuery = z.infer<typeof candidateOffersQuerySchema>;

async function earlyAccessCutoffHours(): Promise<number> {
  return getAppSetting<number>("offers.earlyAccessHours", 48);
}

/**
 * Filtre early-access : les offres earlyAccessPremium ne sont visibles
 * des candidats sans EARLY_ACCESS_OFFERS qu'après N heures.
 */
export async function isOfferVisibleToCandidate(
  offer: {
    earlyAccessPremium: boolean;
    publishedAt: Date | null;
    diffusionMode: string;
    status: string;
  },
  entitlements: Awaited<ReturnType<typeof getEntitlements>>,
): Promise<boolean> {
  if (offer.diffusionMode === "CONFIDENTIAL") return false;
  if (offer.status !== "PUBLISHED") return false;
  if (!offer.earlyAccessPremium) return true;
  if (hasFeature(entitlements, "EARLY_ACCESS_OFFERS")) return true;
  if (!offer.publishedAt) return false;
  const hours = await earlyAccessCutoffHours();
  const unlockAt = offer.publishedAt.getTime() + hours * 60 * 60 * 1000;
  return Date.now() >= unlockAt;
}

function mapPublicDetail(
  offer: {
    id: string;
    title: string;
    description: string;
    opportunityType: PublicOfferDetail["opportunityType"];
    domainId: string | null;
    domain: { nameFr: string } | null;
    experienceMin: number;
    experienceMax: number | null;
    qualifications: string | null;
    country: { nameFr: string } | null;
    city: { nameFr: string } | null;
    remote: boolean;
    mobilityScope: PublicOfferDetail["mobilityScope"];
    startDate: Date | null;
    deadline: Date | null;
    requiredDocuments: unknown;
    earlyAccessPremium: boolean;
    publishedAt: Date | null;
    organization: { name: string; verificationStatus: string };
    skills: Array<{
      isMandatory: boolean;
      skill: { id: string; nameFr: string; nameEn: string };
    }>;
    languages: Array<{
      isMandatory: boolean;
      language: { id: string; nameFr: string; nameEn: string };
    }>;
  },
  extras?: { matchScore?: number | null; matchReasons?: string[]; hasApplied?: boolean },
): PublicOfferDetail {
  return {
    id: offer.id,
    title: offer.title,
    description: offer.description,
    opportunityType: offer.opportunityType,
    domainId: offer.domainId,
    domainNameFr: offer.domain?.nameFr ?? null,
    experienceMin: offer.experienceMin,
    experienceMax: offer.experienceMax,
    qualifications: offer.qualifications,
    countryNameFr: offer.country?.nameFr ?? null,
    cityNameFr: offer.city?.nameFr ?? null,
    remote: offer.remote,
    mobilityScope: offer.mobilityScope,
    startDate: offer.startDate?.toISOString() ?? null,
    deadline: offer.deadline?.toISOString() ?? null,
    requiredDocuments: Array.isArray(offer.requiredDocuments)
      ? offer.requiredDocuments.map(String)
      : ["CV"],
    earlyAccessPremium: offer.earlyAccessPremium,
    publishedAt: offer.publishedAt?.toISOString() ?? null,
    organizationName: offer.organization.name,
    organizationVerified: offer.organization.verificationStatus === "VERIFIED",
    skills: offer.skills.map((s) => ({
      skillId: s.skill.id,
      nameFr: s.skill.nameFr,
      nameEn: s.skill.nameEn,
      isMandatory: s.isMandatory,
    })),
    languages: offer.languages.map((l) => ({
      languageId: l.language.id,
      nameFr: l.language.nameFr,
      nameEn: l.language.nameEn,
      isMandatory: l.isMandatory,
    })),
    matchScore: extras?.matchScore ?? null,
    matchReasons: extras?.matchReasons,
    hasApplied: extras?.hasApplied,
  };
}

export async function listCandidateTargetedOffers(viewer: Viewer, query: CandidateOffersQuery) {
  const profile = await requireCandidateProfile(viewer);
  const entitlements = await getEntitlements(viewer);
  const weights = await getAppSetting<MatchingWeights>(
    "matching.weights",
    DEFAULT_MATCHING_WEIGHTS,
  );
  const loaded = await loadCandidateById(profile.id);
  if (!loaded) throw new NotFoundError();

  const offers = await prisma.offer.findMany({
    where: {
      status: "PUBLISHED",
      diffusionMode: "PUBLIC_TARGETED",
      ...(query.opportunityType ? { opportunityType: query.opportunityType } : {}),
      ...(query.domainId ? { domainId: query.domainId } : {}),
      ...(query.cityId ? { cityId: query.cityId } : {}),
    },
    include: {
      organization: { select: { name: true, verificationStatus: true } },
      domain: { select: { nameFr: true } },
      city: { select: { nameFr: true } },
      skills: { select: { skillId: true, isMandatory: true } },
      languages: { select: { languageId: true, isMandatory: true } },
      applications: {
        where: { candidateId: profile.id },
        select: { id: true },
        take: 1,
      },
    },
    orderBy: { publishedAt: "desc" },
    take: 100,
  });

  const scored = [];
  for (const offer of offers) {
    if (!(await isOfferVisibleToCandidate(offer, entitlements))) continue;
    const match = scoreCandidateAgainstOffer(
      loaded,
      {
        domainId: offer.domainId,
        experienceMin: offer.experienceMin,
        experienceMax: offer.experienceMax,
        countryId: offer.countryId,
        cityId: offer.cityId,
        skills: offer.skills,
        languages: offer.languages,
      },
      weights,
    );
    scored.push({
      id: offer.id,
      title: offer.title,
      organizationName: offer.organization.name,
      cityNameFr: offer.city?.nameFr ?? null,
      opportunityType: offer.opportunityType,
      domainNameFr: offer.domain?.nameFr ?? null,
      excerpt: excerptOf(offer.description),
      publishedAt: offer.publishedAt?.toISOString() ?? null,
      publishedAgoFr: publishedAgoFr(offer.publishedAt),
      matchScore: match.score,
      matchReasons: match.reasons,
      earlyAccessPremium: offer.earlyAccessPremium,
      action: (offer.applications.length > 0 ? "view" : "apply") as "view" | "apply",
      _score: match.score,
    });
  }

  scored.sort((a, b) => b._score - a._score);
  const limit = query.limit ?? 20;
  const offset = query.cursor ? Number.parseInt(query.cursor, 10) || 0 : 0;
  const page = scored.slice(offset, offset + limit);
  const nextOffset = offset + page.length;
  const hasMore = nextOffset < scored.length;

  return {
    items: page.map((row) => {
      const { _score, ...rest } = row;
      void _score;
      return rest;
    }),
    nextCursor: hasMore ? String(nextOffset) : null,
    total: scored.length,
  };
}

export async function getOfferForViewer(viewer: Viewer | null, offerId: string) {
  const offer = await prisma.offer.findUnique({
    where: { id: offerId },
    include: {
      organization: { select: { name: true, verificationStatus: true } },
      domain: { select: { nameFr: true } },
      country: { select: { nameFr: true } },
      city: { select: { nameFr: true } },
      skills: {
        include: { skill: { select: { id: true, nameFr: true, nameEn: true } } },
      },
      languages: {
        include: { language: { select: { id: true, nameFr: true, nameEn: true } } },
      },
    },
  });
  if (!offer) throw new NotFoundError("Offre introuvable.");

  // Confidentielle : jamais pour candidat / public
  if (offer.diffusionMode === "CONFIDENTIAL") {
    throw new NotFoundError("Offre introuvable.");
  }
  if (offer.status !== "PUBLISHED") {
    throw new NotFoundError("Offre introuvable.");
  }

  let matchScore: number | null = null;
  let matchReasons: string[] | undefined;
  let hasApplied = false;

  if (viewer?.role === "CANDIDATE" && viewer.candidateProfileId) {
    const entitlements = await getEntitlements(viewer);
    if (!(await isOfferVisibleToCandidate(offer, entitlements))) {
      throw new NotFoundError("Offre introuvable.");
    }
    const loaded = await loadCandidateById(viewer.candidateProfileId);
    if (loaded) {
      const weights = await getAppSetting<MatchingWeights>(
        "matching.weights",
        DEFAULT_MATCHING_WEIGHTS,
      );
      const offerSkills = await prisma.offerSkill.findMany({ where: { offerId } });
      const offerLangs = await prisma.offerLanguage.findMany({ where: { offerId } });
      const match = scoreCandidateAgainstOffer(
        loaded,
        {
          domainId: offer.domainId,
          experienceMin: offer.experienceMin,
          experienceMax: offer.experienceMax,
          countryId: offer.countryId,
          cityId: offer.cityId,
          skills: offerSkills,
          languages: offerLangs,
        },
        weights,
      );
      matchScore = match.score;
      matchReasons = match.reasons;
    }
    const app = await prisma.application.findUnique({
      where: {
        offerId_candidateId: {
          offerId,
          candidateId: viewer.candidateProfileId,
        },
      },
    });
    hasApplied = Boolean(app);
  }

  return mapPublicDetail(offer, { matchScore, matchReasons, hasApplied });
}

export async function listTopCompatibleOffers(viewer: Viewer, limit = 3) {
  const result = await listCandidateTargetedOffers(viewer, {
    tab: "targeted",
    limit,
  });
  return result.items.slice(0, limit).map((o) => ({
    id: o.id,
    title: o.title,
    organizationName: o.organizationName,
    cityLabel: o.cityNameFr,
    opportunityType: o.opportunityType,
    domainNameFr: o.domainNameFr,
    excerpt: o.excerpt,
    publishedAt: o.publishedAt,
    publishedAgoFr: o.publishedAgoFr,
    matchPercent: o.matchScore,
    action: o.action,
  }));
}

export async function listPublicOffers(query: {
  cursor?: string;
  limit?: number;
  domainId?: string;
}) {
  const limit = query.limit ?? 20;
  const offers = await prisma.offer.findMany({
    where: {
      status: "PUBLISHED",
      diffusionMode: "PUBLIC_TARGETED",
      earlyAccessPremium: false, // page publique : pas d'early access
      ...(query.domainId ? { domainId: query.domainId } : {}),
      ...(query.cursor ? { id: { lt: query.cursor } } : {}),
    },
    orderBy: [{ publishedAt: "desc" }, { id: "desc" }],
    take: limit + 1,
    include: {
      organization: { select: { name: true, verificationStatus: true } },
      domain: { select: { nameFr: true } },
      country: { select: { nameFr: true } },
      city: { select: { nameFr: true } },
    },
  });

  const hasMore = offers.length > limit;
  const page = hasMore ? offers.slice(0, limit) : offers;

  return {
    items: page.map((o) => ({
      id: o.id,
      title: o.title,
      opportunityType: o.opportunityType,
      domainId: o.domainId,
      domainNameFr: o.domain?.nameFr ?? null,
      experienceMin: o.experienceMin,
      experienceMax: o.experienceMax,
      countryNameFr: o.country?.nameFr ?? null,
      cityNameFr: o.city?.nameFr ?? null,
      remote: o.remote,
      mobilityScope: o.mobilityScope,
      startDate: o.startDate?.toISOString() ?? null,
      deadline: o.deadline?.toISOString() ?? null,
      requiredDocuments: Array.isArray(o.requiredDocuments)
        ? o.requiredDocuments.map(String)
        : ["CV"],
      earlyAccessPremium: o.earlyAccessPremium,
      publishedAt: o.publishedAt?.toISOString() ?? null,
      organizationName: o.organization.name,
      organizationVerified: o.organization.verificationStatus === "VERIFIED",
      excerpt: excerptOf(o.description),
    })),
    nextCursor: hasMore ? (page[page.length - 1]?.id ?? null) : null,
  };
}
