import type { Prisma } from "@/generated/prisma/client";
import type { Viewer } from "@/server/auth/viewer";
import { prisma } from "@/server/db";
import { ForbiddenError, NotFoundError } from "@/server/http/errors";
import type { ProjectableCandidate } from "@/server/policies/project-candidate";
import { createDownloadUrl } from "@/server/storage/uploads";

export function requireOrganizationId(viewer: Viewer): string {
  if (!viewer.organizationId) {
    throw new ForbiddenError("Vous devez appartenir à une organisation.");
  }
  return viewer.organizationId;
}

const candidateInclude = {
  primaryDomain: { select: { id: true, nameFr: true, nameEn: true } },
  country: { select: { nameFr: true, iso2: true } },
  city: { select: { nameFr: true } },
  skills: {
    include: { skill: { select: { id: true, nameFr: true, nameEn: true } } },
    orderBy: [{ isTop: "desc" as const }, { sortOrder: "asc" as const }],
  },
  experiences: { orderBy: { startDate: "desc" as const } },
  educations: { orderBy: { endDate: "desc" as const } },
  certifications: { orderBy: { issuedAt: "desc" as const } },
  languages: {
    include: { language: { select: { id: true, nameFr: true, nameEn: true } } },
  },
  documents: {
    where: { kind: "CV" as const, isCurrent: true },
    select: { kind: true, isCurrent: true, storageKey: true, fileName: true },
  },
  secondaryDomains: { select: { domainId: true } },
  mobilityCountries: { select: { countryId: true } },
} satisfies Prisma.CandidateProfileInclude;

export type LoadedCandidate = Prisma.CandidateProfileGetPayload<{
  include: typeof candidateInclude;
}>;

export async function loadCandidateById(candidateId: string): Promise<LoadedCandidate | null> {
  return prisma.candidateProfile.findUnique({
    where: { id: candidateId },
    include: candidateInclude,
  });
}

export async function loadCandidatesByIds(ids: string[]): Promise<LoadedCandidate[]> {
  if (ids.length === 0) return [];
  return prisma.candidateProfile.findMany({
    where: { id: { in: ids } },
    include: candidateInclude,
  });
}

export function toProjectable(row: LoadedCandidate): ProjectableCandidate {
  return {
    id: row.id,
    firstName: row.firstName,
    lastName: row.lastName,
    headline: row.headline,
    photoKey: row.photoKey,
    yearsExperience: row.yearsExperience,
    summary: row.summary,
    availability: row.availability,
    mobilityScope: row.mobilityScope,
    opportunityTypes: row.opportunityTypes,
    hideExactCity: row.hideExactCity,
    cvVisibility: row.cvVisibility,
    primaryDomain: row.primaryDomain,
    country: row.country,
    city: row.city,
    skills: row.skills,
    experiences: row.experiences,
    educations: row.educations,
    certifications: row.certifications,
    languages: row.languages,
    documents: row.documents,
  };
}

export async function resolvePhotoUrl(photoKey: string | null): Promise<string | null> {
  if (!photoKey) return null;
  try {
    const { downloadUrl } = await createDownloadUrl(photoKey);
    return downloadUrl;
  } catch {
    return null;
  }
}

/**
 * Vérifie qu'un candidat est visible pour l'organisation (sinon 404).
 */
export async function assertCandidateVisible(
  candidateId: string,
  organizationId: string,
): Promise<LoadedCandidate> {
  const candidate = await loadCandidateById(candidateId);
  if (!candidate) throw new NotFoundError("Profil introuvable.");

  const user = await prisma.user.findUnique({
    where: { id: candidate.userId },
    select: { status: true },
  });

  const blocked = await prisma.block.findUnique({
    where: {
      candidateId_organizationId: { candidateId, organizationId },
    },
  });

  if (
    !candidate.isActive ||
    !candidate.isSearchable ||
    candidate.moderationStatus !== "APPROVED" ||
    user?.status !== "ACTIVE" ||
    blocked
  ) {
    throw new NotFoundError("Profil introuvable.");
  }

  return candidate;
}

export function toMatchingCandidate(row: LoadedCandidate) {
  return {
    primaryDomainId: row.primaryDomainId,
    secondaryDomainIds: row.secondaryDomains.map((d) => d.domainId),
    skillIds: row.skills.map((s) => s.skillId),
    yearsExperience: row.yearsExperience,
    countryId: row.countryId,
    cityId: row.cityId,
    mobilityCountryIds: row.mobilityCountries.map((m) => m.countryId),
    mobilityScope: row.mobilityScope,
    availability: row.availability,
    languageIds: row.languages.map((l) => l.languageId),
  };
}
