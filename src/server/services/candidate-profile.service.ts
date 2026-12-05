import type { UpdateCandidateProfileInput } from "@/schemas/candidate";
import type { Viewer } from "@/server/auth/viewer";
import { prisma } from "@/server/db";
import { formatDateDouala } from "@/lib/format";
import { NotFoundError, ValidationError } from "@/server/http/errors";
import { computeCompleteness, topCompletenessHint } from "@/server/policies/completeness";
import {
  afterCandidateMutation,
  loadCompletenessInput,
  requireCandidateProfile,
  slugifySkill,
} from "@/server/services/candidate-helpers";
import { confirmUpload, createDownloadUrl, deleteObject } from "@/server/storage";

function iso(d: Date | null | undefined): string | null {
  return d ? d.toISOString() : null;
}

async function signedPhotoUrl(photoKey: string | null): Promise<string | null> {
  if (!photoKey) return null;
  const { downloadUrl } = await createDownloadUrl(photoKey, 300);
  return downloadUrl;
}

export async function getCandidateProfile(viewer: Viewer) {
  const base = await requireCandidateProfile(viewer);
  const profile = await prisma.candidateProfile.findUniqueOrThrow({
    where: { id: base.id },
    include: {
      primaryDomain: { select: { id: true, code: true, nameFr: true, nameEn: true } },
      country: { select: { id: true, iso2: true, nameFr: true, nameEn: true } },
      city: { select: { id: true, nameFr: true, nameEn: true } },
      secondaryDomains: {
        include: { domain: { select: { id: true, code: true, nameFr: true, nameEn: true } } },
      },
      skills: {
        orderBy: [{ isTop: "desc" }, { sortOrder: "asc" }],
        include: { skill: true },
      },
      languages: {
        include: { language: true },
      },
      mobilityCountries: {
        include: { country: { select: { id: true, iso2: true, nameFr: true, nameEn: true } } },
      },
      experiences: { orderBy: { startDate: "desc" } },
      educations: { orderBy: { endDate: "desc" } },
      certifications: { orderBy: { issuedAt: "desc" } },
      badges: true,
    },
  });

  const cv = await prisma.candidateDocument.findFirst({
    where: { candidateId: profile.id, kind: "CV", isCurrent: true },
  });

  const completenessInput = await loadCompletenessInput(profile.id);
  const completeness = computeCompleteness(completenessInput);
  const photoUrl = await signedPhotoUrl(profile.photoKey);

  return {
    id: profile.id,
    firstName: profile.firstName,
    lastName: profile.lastName,
    headline: profile.headline,
    photoUrl,
    yearsExperience: profile.yearsExperience,
    summary: profile.summary,
    availability: profile.availability,
    noticePeriodDays: profile.noticePeriodDays,
    availableFrom: iso(profile.availableFrom),
    mobilityScope: profile.mobilityScope,
    opportunityTypes: profile.opportunityTypes,
    primaryDomain: profile.primaryDomain
      ? {
          id: profile.primaryDomain.id,
          code: profile.primaryDomain.code,
          nameFr: profile.primaryDomain.nameFr,
          nameEn: profile.primaryDomain.nameEn,
        }
      : null,
    country: profile.country
      ? {
          id: profile.country.id,
          code: profile.country.iso2,
          nameFr: profile.country.nameFr,
          nameEn: profile.country.nameEn,
        }
      : null,
    city: profile.city
      ? {
          id: profile.city.id,
          nameFr: profile.city.nameFr,
          nameEn: profile.city.nameEn,
        }
      : null,
    secondaryDomains: profile.secondaryDomains.map((row) => ({
      id: row.domain.id,
      code: row.domain.code,
      nameFr: row.domain.nameFr,
      nameEn: row.domain.nameEn,
    })),
    skills: profile.skills.map((row) => ({
      id: row.id,
      skillId: row.skillId,
      nameFr: row.skill.nameFr,
      nameEn: row.skill.nameEn,
      isTop: row.isTop,
      isApproved: row.skill.isApproved,
    })),
    languages: profile.languages.map((row) => ({
      id: row.id,
      languageId: row.languageId,
      code: row.language.code,
      nameFr: row.language.nameFr,
      level: row.level,
    })),
    mobilityCountries: profile.mobilityCountries.map((row) => ({
      id: row.country.id,
      code: row.country.iso2,
      nameFr: row.country.nameFr,
      nameEn: row.country.nameEn,
    })),
    experiences: profile.experiences.map(mapExperience),
    educations: profile.educations.map(mapEducation),
    certifications: profile.certifications.map(mapCertification),
    badges: profile.badges.map((b) => ({
      kind: b.kind,
      awardedAt: b.awardedAt.toISOString(),
    })),
    cv: cv
      ? {
          fileName: cv.fileName,
          sizeBytes: cv.sizeBytes,
          uploadedAt: cv.uploadedAt.toISOString(),
          uploadedAtLabel: `Mis à jour le ${formatDateDouala(cv.uploadedAt, {
            day: "numeric",
            month: "short",
            year: "numeric",
          })}`,
        }
      : null,
    completeness: {
      score: completeness.score,
      missing: completeness.missing,
      topHintFr: topCompletenessHint(completeness),
    },
    moderationStatus: profile.moderationStatus,
    isActive: profile.isActive,
    isSearchable: profile.isSearchable,
    hideExactCity: profile.hideExactCity,
    cvVisibility: profile.cvVisibility,
  };
}

function mapExperience(row: {
  id: string;
  title: string;
  company: string;
  location: string | null;
  description: string | null;
  startDate: Date;
  endDate: Date | null;
  isCurrent: boolean;
}) {
  return {
    id: row.id,
    title: row.title,
    company: row.company,
    location: row.location,
    description: row.description,
    startDate: row.startDate.toISOString(),
    endDate: iso(row.endDate),
    isCurrent: row.isCurrent,
  };
}

function mapEducation(row: {
  id: string;
  school: string;
  degree: string;
  field: string | null;
  description: string | null;
  startDate: Date | null;
  endDate: Date | null;
}) {
  return {
    id: row.id,
    school: row.school,
    degree: row.degree,
    field: row.field,
    description: row.description,
    startDate: iso(row.startDate),
    endDate: iso(row.endDate),
  };
}

function mapCertification(row: {
  id: string;
  name: string;
  issuer: string;
  issuedAt: Date;
  expiresAt: Date | null;
  credentialUrl: string | null;
}) {
  return {
    id: row.id,
    name: row.name,
    issuer: row.issuer,
    issuedAt: row.issuedAt.toISOString(),
    expiresAt: iso(row.expiresAt),
    credentialUrl: row.credentialUrl,
  };
}

export async function updateCandidateProfile(viewer: Viewer, input: UpdateCandidateProfileInput) {
  const profile = await requireCandidateProfile(viewer);

  if (input.primaryDomainId) {
    const domain = await prisma.domain.findFirst({
      where: { id: input.primaryDomainId, isActive: true },
    });
    if (!domain) {
      throw new ValidationError("Domaine introuvable.", {
        primaryDomainId: ["Domaine introuvable."],
      });
    }
  }
  if (input.countryId) {
    const country = await prisma.country.findUnique({ where: { id: input.countryId } });
    if (!country) {
      throw new ValidationError("Pays introuvable.", { countryId: ["Pays introuvable."] });
    }
  }
  if (input.cityId) {
    const city = await prisma.city.findUnique({ where: { id: input.cityId } });
    if (!city) {
      throw new ValidationError("Ville introuvable.", { cityId: ["Ville introuvable."] });
    }
    if (input.countryId && city.countryId !== input.countryId) {
      throw new ValidationError("La ville ne correspond pas au pays.", {
        cityId: ["La ville ne correspond pas au pays."],
      });
    }
  }

  await prisma.candidateProfile.update({
    where: { id: profile.id },
    data: {
      ...(input.firstName !== undefined ? { firstName: input.firstName } : {}),
      ...(input.lastName !== undefined ? { lastName: input.lastName } : {}),
      ...(input.headline !== undefined ? { headline: input.headline } : {}),
      ...(input.primaryDomainId !== undefined ? { primaryDomainId: input.primaryDomainId } : {}),
      ...(input.yearsExperience !== undefined ? { yearsExperience: input.yearsExperience } : {}),
      ...(input.summary !== undefined ? { summary: input.summary } : {}),
      ...(input.countryId !== undefined ? { countryId: input.countryId } : {}),
      ...(input.cityId !== undefined ? { cityId: input.cityId } : {}),
      ...(input.availability !== undefined ? { availability: input.availability } : {}),
      ...(input.noticePeriodDays !== undefined ? { noticePeriodDays: input.noticePeriodDays } : {}),
      ...(input.availableFrom !== undefined
        ? { availableFrom: input.availableFrom ? new Date(input.availableFrom) : null }
        : {}),
      ...(input.mobilityScope !== undefined ? { mobilityScope: input.mobilityScope } : {}),
      ...(input.opportunityTypes !== undefined ? { opportunityTypes: input.opportunityTypes } : {}),
    },
  });

  if (input.firstName || input.lastName) {
    const updated = await prisma.candidateProfile.findUniqueOrThrow({
      where: { id: profile.id },
    });
    await prisma.user.update({
      where: { id: viewer.user.id },
      data: { name: `${updated.firstName} ${updated.lastName}`.trim() },
    });
  }

  await afterCandidateMutation(profile.id, viewer.user.id, { significant: true });
  return getCandidateProfile(viewer);
}

export async function setCandidatePhoto(viewer: Viewer, key: string) {
  const profile = await requireCandidateProfile(viewer);
  const confirmed = await confirmUpload(key, viewer.user.id);
  if (!confirmed.key.startsWith("photo/")) {
    throw new ValidationError("La clé ne correspond pas à une photo.", {
      key: ["Type de fichier attendu : PHOTO."],
    });
  }

  const previousKey = profile.photoKey;
  await prisma.candidateProfile.update({
    where: { id: profile.id },
    data: { photoKey: confirmed.key },
  });

  if (previousKey && previousKey !== confirmed.key) {
    await deleteObject(previousKey).catch(() => undefined);
  }

  await afterCandidateMutation(profile.id, viewer.user.id);
  const photoUrl = await signedPhotoUrl(confirmed.key);
  return { photoUrl: photoUrl ?? "", key: confirmed.key };
}

async function assertOwnedExperience(viewer: Viewer, id: string) {
  const profile = await requireCandidateProfile(viewer);
  const row = await prisma.experience.findUnique({ where: { id } });
  if (!row || row.candidateId !== profile.id) throw new NotFoundError();
  return { profile, row };
}

async function assertOwnedEducation(viewer: Viewer, id: string) {
  const profile = await requireCandidateProfile(viewer);
  const row = await prisma.education.findUnique({ where: { id } });
  if (!row || row.candidateId !== profile.id) throw new NotFoundError();
  return { profile, row };
}

async function assertOwnedCertification(viewer: Viewer, id: string) {
  const profile = await requireCandidateProfile(viewer);
  const row = await prisma.certification.findUnique({ where: { id } });
  if (!row || row.candidateId !== profile.id) throw new NotFoundError();
  return { profile, row };
}

export async function listExperiences(viewer: Viewer) {
  const profile = await requireCandidateProfile(viewer);
  const items = await prisma.experience.findMany({
    where: { candidateId: profile.id },
    orderBy: { startDate: "desc" },
  });
  return { items: items.map(mapExperience) };
}

export async function createExperience(
  viewer: Viewer,
  body: {
    title: string;
    company: string;
    location?: string | null;
    description?: string | null;
    startDate: string;
    endDate?: string | null;
    isCurrent?: boolean;
  },
) {
  const profile = await requireCandidateProfile(viewer);
  const row = await prisma.experience.create({
    data: {
      candidateId: profile.id,
      title: body.title,
      company: body.company,
      location: body.location ?? null,
      description: body.description ?? null,
      startDate: new Date(body.startDate),
      endDate: body.endDate ? new Date(body.endDate) : null,
      isCurrent: body.isCurrent ?? false,
    },
  });
  await afterCandidateMutation(profile.id, viewer.user.id);
  return mapExperience(row);
}

export async function updateExperience(
  viewer: Viewer,
  id: string,
  body: Partial<{
    title: string;
    company: string;
    location: string | null;
    description: string | null;
    startDate: string;
    endDate: string | null;
    isCurrent: boolean;
  }>,
) {
  const { profile } = await assertOwnedExperience(viewer, id);
  const row = await prisma.experience.update({
    where: { id },
    data: {
      ...(body.title !== undefined ? { title: body.title } : {}),
      ...(body.company !== undefined ? { company: body.company } : {}),
      ...(body.location !== undefined ? { location: body.location } : {}),
      ...(body.description !== undefined ? { description: body.description } : {}),
      ...(body.startDate !== undefined ? { startDate: new Date(body.startDate) } : {}),
      ...(body.endDate !== undefined
        ? { endDate: body.endDate ? new Date(body.endDate) : null }
        : {}),
      ...(body.isCurrent !== undefined ? { isCurrent: body.isCurrent } : {}),
    },
  });
  await afterCandidateMutation(profile.id, viewer.user.id);
  return mapExperience(row);
}

export async function deleteExperience(viewer: Viewer, id: string) {
  const { profile } = await assertOwnedExperience(viewer, id);
  await prisma.experience.delete({ where: { id } });
  await afterCandidateMutation(profile.id, viewer.user.id);
  return { deleted: true as const };
}

export async function getExperience(viewer: Viewer, id: string) {
  const { row } = await assertOwnedExperience(viewer, id);
  return mapExperience(row);
}

export async function listEducations(viewer: Viewer) {
  const profile = await requireCandidateProfile(viewer);
  const items = await prisma.education.findMany({
    where: { candidateId: profile.id },
    orderBy: { endDate: "desc" },
  });
  return { items: items.map(mapEducation) };
}

export async function createEducation(
  viewer: Viewer,
  body: {
    school: string;
    degree: string;
    field?: string | null;
    description?: string | null;
    startDate?: string | null;
    endDate?: string | null;
  },
) {
  const profile = await requireCandidateProfile(viewer);
  const row = await prisma.education.create({
    data: {
      candidateId: profile.id,
      school: body.school,
      degree: body.degree,
      field: body.field ?? null,
      description: body.description ?? null,
      startDate: body.startDate ? new Date(body.startDate) : null,
      endDate: body.endDate ? new Date(body.endDate) : null,
    },
  });
  await afterCandidateMutation(profile.id, viewer.user.id);
  return mapEducation(row);
}

export async function updateEducation(
  viewer: Viewer,
  id: string,
  body: Partial<{
    school: string;
    degree: string;
    field: string | null;
    description: string | null;
    startDate: string | null;
    endDate: string | null;
  }>,
) {
  const { profile } = await assertOwnedEducation(viewer, id);
  const row = await prisma.education.update({
    where: { id },
    data: {
      ...(body.school !== undefined ? { school: body.school } : {}),
      ...(body.degree !== undefined ? { degree: body.degree } : {}),
      ...(body.field !== undefined ? { field: body.field } : {}),
      ...(body.description !== undefined ? { description: body.description } : {}),
      ...(body.startDate !== undefined
        ? { startDate: body.startDate ? new Date(body.startDate) : null }
        : {}),
      ...(body.endDate !== undefined
        ? { endDate: body.endDate ? new Date(body.endDate) : null }
        : {}),
    },
  });
  await afterCandidateMutation(profile.id, viewer.user.id);
  return mapEducation(row);
}

export async function deleteEducation(viewer: Viewer, id: string) {
  const { profile } = await assertOwnedEducation(viewer, id);
  await prisma.education.delete({ where: { id } });
  await afterCandidateMutation(profile.id, viewer.user.id);
  return { deleted: true as const };
}

export async function getEducation(viewer: Viewer, id: string) {
  const { row } = await assertOwnedEducation(viewer, id);
  return mapEducation(row);
}

export async function listCertifications(viewer: Viewer) {
  const profile = await requireCandidateProfile(viewer);
  const items = await prisma.certification.findMany({
    where: { candidateId: profile.id },
    orderBy: { issuedAt: "desc" },
  });
  return { items: items.map(mapCertification) };
}

export async function createCertification(
  viewer: Viewer,
  body: {
    name: string;
    issuer: string;
    issuedAt: string;
    expiresAt?: string | null;
    credentialUrl?: string | null;
  },
) {
  const profile = await requireCandidateProfile(viewer);
  const row = await prisma.certification.create({
    data: {
      candidateId: profile.id,
      name: body.name,
      issuer: body.issuer,
      issuedAt: new Date(body.issuedAt),
      expiresAt: body.expiresAt ? new Date(body.expiresAt) : null,
      credentialUrl: body.credentialUrl ?? null,
    },
  });
  await afterCandidateMutation(profile.id, viewer.user.id);
  return mapCertification(row);
}

export async function updateCertification(
  viewer: Viewer,
  id: string,
  body: Partial<{
    name: string;
    issuer: string;
    issuedAt: string;
    expiresAt: string | null;
    credentialUrl: string | null;
  }>,
) {
  const { profile } = await assertOwnedCertification(viewer, id);
  const row = await prisma.certification.update({
    where: { id },
    data: {
      ...(body.name !== undefined ? { name: body.name } : {}),
      ...(body.issuer !== undefined ? { issuer: body.issuer } : {}),
      ...(body.issuedAt !== undefined ? { issuedAt: new Date(body.issuedAt) } : {}),
      ...(body.expiresAt !== undefined
        ? { expiresAt: body.expiresAt ? new Date(body.expiresAt) : null }
        : {}),
      ...(body.credentialUrl !== undefined ? { credentialUrl: body.credentialUrl } : {}),
    },
  });
  await afterCandidateMutation(profile.id, viewer.user.id);
  return mapCertification(row);
}

export async function deleteCertification(viewer: Viewer, id: string) {
  const { profile } = await assertOwnedCertification(viewer, id);
  await prisma.certification.delete({ where: { id } });
  await afterCandidateMutation(profile.id, viewer.user.id);
  return { deleted: true as const };
}

export async function getCertification(viewer: Viewer, id: string) {
  const { row } = await assertOwnedCertification(viewer, id);
  return mapCertification(row);
}

export async function replaceSkills(
  viewer: Viewer,
  skills: Array<{ skillId?: string; name?: string; isTop?: boolean }>,
) {
  const profile = await requireCandidateProfile(viewer);

  const resolved: Array<{ skillId: string; isTop: boolean; sortOrder: number }> = [];
  let sortOrder = 0;
  for (const item of skills) {
    let skillId = item.skillId;
    if (!skillId && item.name) {
      const slug = slugifySkill(item.name) || `skill-${Date.now()}`;
      const existing = await prisma.skill.findFirst({
        where: {
          OR: [{ slug }, { nameFr: { equals: item.name, mode: "insensitive" } }],
        },
      });
      if (existing) {
        skillId = existing.id;
      } else {
        const created = await prisma.skill.create({
          data: {
            slug: `${slug}-${Math.random().toString(36).slice(2, 6)}`,
            nameFr: item.name,
            nameEn: item.name,
            isApproved: false,
          },
        });
        skillId = created.id;
      }
    }
    if (!skillId) {
      throw new ValidationError("Chaque compétence doit avoir un skillId ou un name.", {
        skills: ["skillId ou name requis."],
      });
    }
    const exists = await prisma.skill.findUnique({ where: { id: skillId } });
    if (!exists) {
      throw new ValidationError("Compétence introuvable.", {
        skills: [`Compétence ${skillId} introuvable.`],
      });
    }
    resolved.push({ skillId, isTop: item.isTop ?? false, sortOrder });
    sortOrder += 1;
  }

  await prisma.$transaction(async (tx) => {
    await tx.candidateSkill.deleteMany({ where: { candidateId: profile.id } });
    if (resolved.length > 0) {
      await tx.candidateSkill.createMany({
        data: resolved.map((r) => ({
          candidateId: profile.id,
          skillId: r.skillId,
          isTop: r.isTop,
          sortOrder: r.sortOrder,
        })),
      });
    }
  });

  await afterCandidateMutation(profile.id, viewer.user.id);
  return getCandidateProfile(viewer);
}

export async function replaceLanguages(
  viewer: Viewer,
  languages: Array<{ languageId: string; level: "BASIC" | "INTERMEDIATE" | "FLUENT" | "NATIVE" }>,
) {
  const profile = await requireCandidateProfile(viewer);
  for (const lang of languages) {
    const exists = await prisma.language.findUnique({ where: { id: lang.languageId } });
    if (!exists) {
      throw new ValidationError("Langue introuvable.", {
        languages: [`Langue ${lang.languageId} introuvable.`],
      });
    }
  }

  await prisma.$transaction(async (tx) => {
    await tx.candidateLanguage.deleteMany({ where: { candidateId: profile.id } });
    if (languages.length > 0) {
      await tx.candidateLanguage.createMany({
        data: languages.map((l) => ({
          candidateId: profile.id,
          languageId: l.languageId,
          level: l.level,
        })),
      });
    }
  });

  await afterCandidateMutation(profile.id, viewer.user.id);
  return getCandidateProfile(viewer);
}

export async function replaceMobility(
  viewer: Viewer,
  input: { countryIds: string[]; secondaryDomainIds?: string[] },
) {
  const profile = await requireCandidateProfile(viewer);

  for (const countryId of input.countryIds) {
    const exists = await prisma.country.findUnique({ where: { id: countryId } });
    if (!exists) {
      throw new ValidationError("Pays de mobilité introuvable.", {
        countryIds: [`Pays ${countryId} introuvable.`],
      });
    }
  }

  const secondaryDomainIds = input.secondaryDomainIds ?? [];
  for (const domainId of secondaryDomainIds) {
    const exists = await prisma.domain.findFirst({
      where: { id: domainId, isActive: true },
    });
    if (!exists) {
      throw new ValidationError("Domaine secondaire introuvable.", {
        secondaryDomainIds: [`Domaine ${domainId} introuvable.`],
      });
    }
  }

  await prisma.$transaction(async (tx) => {
    await tx.candidateMobilityCountry.deleteMany({ where: { candidateId: profile.id } });
    if (input.countryIds.length > 0) {
      await tx.candidateMobilityCountry.createMany({
        data: input.countryIds.map((countryId) => ({
          candidateId: profile.id,
          countryId,
        })),
      });
    }
    if (input.secondaryDomainIds) {
      await tx.candidateSecondaryDomain.deleteMany({ where: { candidateId: profile.id } });
      if (secondaryDomainIds.length > 0) {
        await tx.candidateSecondaryDomain.createMany({
          data: secondaryDomainIds.map((domainId) => ({
            candidateId: profile.id,
            domainId,
          })),
        });
      }
    }
  });

  await afterCandidateMutation(profile.id, viewer.user.id);
  return getCandidateProfile(viewer);
}
