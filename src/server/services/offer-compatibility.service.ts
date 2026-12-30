import { createHash } from "node:crypto";

import type {
  OfferCompatibilityBody,
  OfferCompatibilityResponse,
} from "@/schemas/offer-compatibility";
import { getAnthropicClient } from "@/server/ai/anthropic";
import {
  analyzeOfferCompatibility,
  type CompatibilityPayload,
} from "@/server/ai/offer-compatibility";
import type { Viewer } from "@/server/auth/viewer";
import { prisma } from "@/server/db";
import { NotFoundError } from "@/server/http/errors";
import { getEntitlements } from "@/server/policies/entitlements";
import { audit } from "@/server/services/audit";
import { requireCandidateProfile } from "@/server/services/candidate-helpers";
import { isOfferVisibleToCandidate } from "@/server/services/candidate-offers.service";

const EMAIL_RE = /[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}/gi;
const INTERNATIONAL_PHONE_RE = /\+\d[\d\s().-]{7,}\d/g;

const EMPTY: Omit<OfferCompatibilityResponse, "status"> = {
  score: null,
  verdict: null,
  summary: null,
  strengths: [],
  gaps: [],
};

function withoutContacts(value: string | null | undefined): string | null {
  if (!value) return null;
  const cleaned = value.replace(EMAIL_RE, "").replace(INTERNATIONAL_PHONE_RE, "").trim();
  return cleaned || null;
}

function isoDay(value: Date | null | undefined): string | null {
  return value ? value.toISOString().slice(0, 10) : null;
}

function asStringArray(value: unknown): string[] {
  return Array.isArray(value)
    ? value.filter((item): item is string => typeof item === "string")
    : [];
}

export function compatibilityInputHash(payload: CompatibilityPayload): string {
  return createHash("sha256").update(JSON.stringify(payload)).digest("hex");
}

async function loadVisibleOffer(viewer: Viewer, offerId: string) {
  const offer = await prisma.offer.findUnique({
    where: { id: offerId },
    include: {
      domain: { select: { nameFr: true } },
      country: { select: { nameFr: true } },
      city: { select: { nameFr: true } },
      skills: { include: { skill: { select: { nameFr: true } } } },
      languages: { include: { language: { select: { nameFr: true } } } },
    },
  });
  if (!offer || offer.diffusionMode === "CONFIDENTIAL" || offer.status !== "PUBLISHED") {
    throw new NotFoundError("Offre introuvable.");
  }
  const entitlements = await getEntitlements(viewer);
  if (!(await isOfferVisibleToCandidate(offer, entitlements))) {
    throw new NotFoundError("Offre introuvable.");
  }
  return offer;
}

async function loadCandidateSnapshot(candidateId: string) {
  return prisma.candidateProfile.findUniqueOrThrow({
    where: { id: candidateId },
    select: {
      headline: true,
      summary: true,
      yearsExperience: true,
      availability: true,
      noticePeriodDays: true,
      availableFrom: true,
      mobilityScope: true,
      opportunityTypes: true,
      primaryDomain: { select: { nameFr: true } },
      country: { select: { nameFr: true } },
      city: { select: { nameFr: true } },
      secondaryDomains: { select: { domain: { select: { nameFr: true } } } },
      skills: {
        orderBy: [{ isTop: "desc" }, { sortOrder: "asc" }],
        select: { isTop: true, skill: { select: { nameFr: true } } },
      },
      experiences: {
        orderBy: { startDate: "desc" },
        select: {
          title: true,
          company: true,
          location: true,
          description: true,
          startDate: true,
          endDate: true,
          isCurrent: true,
        },
      },
      educations: {
        orderBy: { endDate: "desc" },
        select: {
          school: true,
          degree: true,
          field: true,
          description: true,
          startDate: true,
          endDate: true,
        },
      },
      certifications: {
        orderBy: { issuedAt: "desc" },
        select: { name: true, issuer: true, issuedAt: true, expiresAt: true },
      },
      languages: {
        select: { level: true, language: { select: { nameFr: true } } },
      },
      mobilityCountries: { select: { country: { select: { nameFr: true } } } },
    },
  });
}

export function buildCompatibilityPayload(
  offer: Awaited<ReturnType<typeof loadVisibleOffer>>,
  candidate: Awaited<ReturnType<typeof loadCandidateSnapshot>>,
): CompatibilityPayload {
  return {
    offer: {
      title: withoutContacts(offer.title),
      description: withoutContacts(offer.description),
      opportunityType: offer.opportunityType,
      domain: offer.domain?.nameFr ?? null,
      experienceMin: offer.experienceMin,
      experienceMax: offer.experienceMax,
      qualifications: withoutContacts(offer.qualifications),
      country: offer.country?.nameFr ?? null,
      city: offer.city?.nameFr ?? null,
      remote: offer.remote,
      mobilityScope: offer.mobilityScope,
      skills: offer.skills.map((item) => ({
        name: item.skill.nameFr,
        mandatory: item.isMandatory,
      })),
      languages: offer.languages.map((item) => ({
        name: item.language.nameFr,
        mandatory: item.isMandatory,
      })),
    },
    candidate: {
      headline: withoutContacts(candidate.headline),
      summary: withoutContacts(candidate.summary),
      yearsExperience: candidate.yearsExperience,
      availability: candidate.availability,
      noticePeriodDays: candidate.noticePeriodDays,
      availableFrom: isoDay(candidate.availableFrom),
      mobilityScope: candidate.mobilityScope,
      opportunityTypes: candidate.opportunityTypes,
      primaryDomain: candidate.primaryDomain?.nameFr ?? null,
      secondaryDomains: candidate.secondaryDomains.map((item) => item.domain.nameFr),
      country: candidate.country?.nameFr ?? null,
      city: candidate.city?.nameFr ?? null,
      skills: candidate.skills.map((item) => ({ name: item.skill.nameFr, top: item.isTop })),
      languages: candidate.languages.map((item) => ({
        name: item.language.nameFr,
        level: item.level,
      })),
      mobilityCountries: candidate.mobilityCountries.map((item) => item.country.nameFr),
      experiences: candidate.experiences.map((item) => ({
        title: withoutContacts(item.title),
        company: withoutContacts(item.company),
        location: withoutContacts(item.location),
        description: withoutContacts(item.description),
        start: isoDay(item.startDate),
        end: item.isCurrent ? null : isoDay(item.endDate),
        current: item.isCurrent,
      })),
      educations: candidate.educations.map((item) => ({
        school: withoutContacts(item.school),
        degree: withoutContacts(item.degree),
        field: withoutContacts(item.field),
        description: withoutContacts(item.description),
        start: isoDay(item.startDate),
        end: isoDay(item.endDate),
      })),
      certifications: candidate.certifications.map((item) => ({
        name: withoutContacts(item.name),
        issuer: withoutContacts(item.issuer),
        issuedOn: isoDay(item.issuedAt),
        expiresOn: isoDay(item.expiresAt),
      })),
    },
  };
}

function readyFromCache(row: {
  score: number;
  verdict: OfferCompatibilityResponse["verdict"];
  summary: string;
  strengths: unknown;
  gaps: unknown;
}): OfferCompatibilityResponse {
  return {
    status: "READY",
    score: row.score,
    verdict: row.verdict,
    summary: row.summary,
    strengths: asStringArray(row.strengths),
    gaps: asStringArray(row.gaps),
  };
}

/**
 * Avis IA consultatif. Ne bloque jamais la candidature et ne remplace pas le score par règles.
 */
export async function analyzeOfferCompatibilityForCandidate(
  viewer: Viewer,
  offerId: string,
  body: OfferCompatibilityBody,
  ctx: { request?: Request; requestId?: string },
): Promise<OfferCompatibilityResponse> {
  const profile = await requireCandidateProfile(viewer);
  const offer = await loadVisibleOffer(viewer, offerId);

  let consentAt = profile.offerAiConsentAt;
  if (!consentAt) {
    if (body.consent !== true) {
      return { status: "CONSENT_REQUIRED", ...EMPTY };
    }
    const updated = await prisma.candidateProfile.update({
      where: { id: profile.id },
      data: { offerAiConsentAt: new Date() },
      select: { offerAiConsentAt: true },
    });
    consentAt = updated.offerAiConsentAt;
    await audit(
      { viewer, request: ctx.request, requestId: ctx.requestId },
      "OFFER_AI_CONSENT_GIVEN",
      { type: "CandidateProfile", id: profile.id },
      { provider: "anthropic" },
    );
  }

  const candidate = await loadCandidateSnapshot(profile.id);
  const payload = buildCompatibilityPayload(offer, candidate);
  const inputHash = compatibilityInputHash(payload);

  const cached = await prisma.offerCompatibility.findUnique({
    where: { candidateId_offerId: { candidateId: profile.id, offerId } },
  });
  if (cached && cached.inputHash === inputHash) {
    return readyFromCache(cached);
  }

  const client = getAnthropicClient();
  if (!client) return { status: "UNAVAILABLE", ...EMPTY };

  const result = await analyzeOfferCompatibility(client, payload);
  await audit(
    { viewer, request: ctx.request, requestId: ctx.requestId },
    "OFFER_COMPATIBILITY_ANALYZED",
    { type: "Offer", id: offerId },
    { provider: "anthropic", status: result.status, candidateId: profile.id },
  );

  if (result.status !== "READY") {
    return { status: "UNAVAILABLE", ...EMPTY };
  }

  await prisma.offerCompatibility.upsert({
    where: { candidateId_offerId: { candidateId: profile.id, offerId } },
    create: {
      candidateId: profile.id,
      offerId,
      inputHash,
      score: result.score,
      verdict: result.verdict,
      summary: result.summary,
      strengths: result.strengths,
      gaps: result.gaps,
    },
    update: {
      inputHash,
      score: result.score,
      verdict: result.verdict,
      summary: result.summary,
      strengths: result.strengths,
      gaps: result.gaps,
    },
  });

  return {
    status: "READY",
    score: result.score,
    verdict: result.verdict,
    summary: result.summary,
    strengths: result.strengths,
    gaps: result.gaps,
  };
}
