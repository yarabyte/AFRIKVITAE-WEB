import type { Prisma } from "@/generated/prisma/client";

import type { CreateOfferBody, OfferDetail, UpdateOfferBody } from "@/schemas/offer";
import type { Viewer } from "@/server/auth/viewer";
import { prisma } from "@/server/db";
import {
  ConflictError,
  ForbiddenError,
  NotFoundError,
  PlanRequiredError,
  ValidationError,
} from "@/server/http/errors";
import { getEntitlements } from "@/server/policies/entitlements";
import { notifyCompatibleCandidates } from "@/server/jobs/notify-compatible-offers";
import { daysUntil, offerIncludeForMatching } from "@/server/services/offer-matching";
import {
  assertOfferTransition,
  canPublishFrom,
  offerBadgeFr,
} from "@/server/services/offer-status";
import { requireOrganizationId } from "@/server/services/recruiter-helpers";
import { getAppSetting } from "@/server/services/settings";

const offerDetailInclude = {
  organization: { select: { id: true, name: true, verificationStatus: true } },
  domain: { select: { nameFr: true } },
  country: { select: { nameFr: true } },
  city: { select: { nameFr: true } },
  skills: {
    include: { skill: { select: { id: true, nameFr: true, nameEn: true } } },
  },
  languages: {
    include: { language: { select: { id: true, nameFr: true, nameEn: true } } },
  },
} satisfies Prisma.OfferInclude;

type OfferLoaded = Prisma.OfferGetPayload<{ include: typeof offerDetailInclude }>;

function parseRequiredDocuments(value: unknown): string[] {
  if (Array.isArray(value)) return value.map(String);
  return ["CV"];
}

function toOfferDetail(offer: OfferLoaded): OfferDetail {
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
    countryId: offer.countryId,
    countryNameFr: offer.country?.nameFr ?? null,
    cityId: offer.cityId,
    cityNameFr: offer.city?.nameFr ?? null,
    remote: offer.remote,
    mobilityScope: offer.mobilityScope,
    startDate: offer.startDate?.toISOString() ?? null,
    deadline: offer.deadline?.toISOString() ?? null,
    requiredDocuments: parseRequiredDocuments(offer.requiredDocuments),
    diffusionMode: offer.diffusionMode,
    status: offer.status,
    publishedAt: offer.publishedAt?.toISOString() ?? null,
    expiresAt: offer.expiresAt?.toISOString() ?? null,
    earlyAccessPremium: offer.earlyAccessPremium,
    paidByPaymentId: offer.paidByPaymentId,
    organizationId: offer.organizationId,
    organizationName: offer.organization.name,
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
    createdAt: offer.createdAt.toISOString(),
    updatedAt: offer.updatedAt.toISOString(),
  };
}

async function requireOrgOffer(viewer: Viewer, offerId: string) {
  const organizationId = requireOrganizationId(viewer);
  const offer = await prisma.offer.findFirst({
    where: { id: offerId, organizationId },
    include: offerDetailInclude,
  });
  if (!offer) throw new NotFoundError("Offre introuvable.");
  return offer;
}

async function replaceSkillsAndLanguages(
  offerId: string,
  skills: CreateOfferBody["skills"],
  languages: CreateOfferBody["languages"],
  tx: Prisma.TransactionClient = prisma,
) {
  await tx.offerSkill.deleteMany({ where: { offerId } });
  await tx.offerLanguage.deleteMany({ where: { offerId } });
  if (skills && skills.length > 0) {
    await tx.offerSkill.createMany({
      data: skills.map((s) => ({
        offerId,
        skillId: s.skillId,
        isMandatory: s.isMandatory ?? false,
      })),
    });
  }
  if (languages && languages.length > 0) {
    await tx.offerLanguage.createMany({
      data: languages.map((l) => ({
        offerId,
        languageId: l.languageId,
        isMandatory: l.isMandatory ?? false,
      })),
    });
  }
}

export async function listRecruiterOffers(
  viewer: Viewer,
  query: { status?: string; cursor?: string; limit?: number },
) {
  const organizationId = requireOrganizationId(viewer);
  const limit = query.limit ?? 20;

  const offers = await prisma.offer.findMany({
    where: {
      organizationId,
      ...(query.status ? { status: query.status as never } : {}),
      ...(query.cursor ? { id: { lt: query.cursor } } : {}),
    },
    orderBy: [{ updatedAt: "desc" }, { id: "desc" }],
    take: limit + 1,
    include: {
      ...offerIncludeForMatching,
      city: { select: { nameFr: true } },
      _count: {
        select: { applications: true, confidentialShortlists: true },
      },
    },
  });

  const hasMore = offers.length > limit;
  const page = hasMore ? offers.slice(0, limit) : offers;

  // highMatchCount : candidatures avec score ≥ 90 (approximation maquette)
  const items = page.map((o) => ({
    id: o.id,
    title: o.title,
    status: o.status,
    diffusionMode: o.diffusionMode,
    badge: offerBadgeFr(o.status, o.diffusionMode),
    applicationsCount: o._count.applications,
    highMatchCount: 0, // filled below
    confidentialShortlistCount: o._count.confidentialShortlists,
    cityNameFr: o.city?.nameFr ?? null,
    expiresAt: o.expiresAt?.toISOString() ?? null,
    expiresInDays: daysUntil(o.expiresAt),
    publishedAt: o.publishedAt?.toISOString() ?? null,
    opportunityType: o.opportunityType,
  }));

  if (page.length > 0) {
    const ids = page.map((o) => o.id);
    const high = await prisma.application.groupBy({
      by: ["offerId"],
      where: { offerId: { in: ids }, matchScore: { gte: 90 } },
      _count: { _all: true },
    });
    const map = new Map(high.map((h) => [h.offerId, h._count._all]));
    for (const item of items) {
      item.highMatchCount = map.get(item.id) ?? 0;
    }
  }

  return {
    items,
    nextCursor: hasMore ? (page[page.length - 1]?.id ?? null) : null,
  };
}

export async function getRecruiterOffer(viewer: Viewer, offerId: string) {
  const offer = await requireOrgOffer(viewer, offerId);
  return toOfferDetail(offer);
}

export async function createOffer(viewer: Viewer, body: CreateOfferBody) {
  const organizationId = requireOrganizationId(viewer);
  if (body.experienceMax != null && body.experienceMax < (body.experienceMin ?? 0)) {
    throw new ValidationError("L'expérience maximale doit être ≥ minimale.", {
      experienceMax: ["Valeur incohérente."],
    });
  }

  const offer = await prisma.$transaction(async (tx) => {
    const created = await tx.offer.create({
      data: {
        organizationId,
        createdById: viewer.user.id,
        title: body.title,
        description: body.description,
        opportunityType: body.opportunityType,
        domainId: body.domainId ?? null,
        experienceMin: body.experienceMin ?? 0,
        experienceMax: body.experienceMax ?? null,
        qualifications: body.qualifications ?? null,
        countryId: body.countryId ?? null,
        cityId: body.cityId ?? null,
        remote: body.remote ?? false,
        mobilityScope: body.mobilityScope ?? null,
        startDate: body.startDate ? new Date(body.startDate) : null,
        deadline: body.deadline ? new Date(body.deadline) : null,
        requiredDocuments: body.requiredDocuments ?? ["CV"],
        diffusionMode: body.diffusionMode ?? "PUBLIC_TARGETED",
        earlyAccessPremium: body.earlyAccessPremium ?? false,
        status: "DRAFT",
      },
    });
    await replaceSkillsAndLanguages(created.id, body.skills, body.languages, tx);
    return created;
  });

  return getRecruiterOffer(viewer, offer.id);
}

export async function updateOffer(viewer: Viewer, offerId: string, body: UpdateOfferBody) {
  const existing = await requireOrgOffer(viewer, offerId);
  if (existing.status === "CLOSED" || existing.status === "EXPIRED") {
    throw new ConflictError("Cette offre ne peut plus être modifiée.");
  }
  if (existing.status === "PUBLISHED") {
    // modifications légères autorisées, pas de changement de diffusionMode vers confidential après coup sans republier
  }

  await prisma.$transaction(async (tx) => {
    await tx.offer.update({
      where: { id: offerId },
      data: {
        ...(body.title !== undefined ? { title: body.title } : {}),
        ...(body.description !== undefined ? { description: body.description } : {}),
        ...(body.opportunityType !== undefined ? { opportunityType: body.opportunityType } : {}),
        ...(body.domainId !== undefined ? { domainId: body.domainId } : {}),
        ...(body.experienceMin !== undefined ? { experienceMin: body.experienceMin } : {}),
        ...(body.experienceMax !== undefined ? { experienceMax: body.experienceMax } : {}),
        ...(body.qualifications !== undefined ? { qualifications: body.qualifications } : {}),
        ...(body.countryId !== undefined ? { countryId: body.countryId } : {}),
        ...(body.cityId !== undefined ? { cityId: body.cityId } : {}),
        ...(body.remote !== undefined ? { remote: body.remote } : {}),
        ...(body.mobilityScope !== undefined ? { mobilityScope: body.mobilityScope } : {}),
        ...(body.startDate !== undefined
          ? { startDate: body.startDate ? new Date(body.startDate) : null }
          : {}),
        ...(body.deadline !== undefined
          ? { deadline: body.deadline ? new Date(body.deadline) : null }
          : {}),
        ...(body.requiredDocuments !== undefined
          ? { requiredDocuments: body.requiredDocuments }
          : {}),
        ...(body.diffusionMode !== undefined ? { diffusionMode: body.diffusionMode } : {}),
        ...(body.earlyAccessPremium !== undefined
          ? { earlyAccessPremium: body.earlyAccessPremium }
          : {}),
      },
    });
    if (body.skills !== undefined || body.languages !== undefined) {
      await replaceSkillsAndLanguages(
        offerId,
        body.skills ??
          existing.skills.map((s) => ({
            skillId: s.skillId,
            isMandatory: s.isMandatory,
          })),
        body.languages ??
          existing.languages.map((l) => ({
            languageId: l.languageId,
            isMandatory: l.isMandatory,
          })),
        tx,
      );
    }
  });

  return getRecruiterOffer(viewer, offerId);
}

async function assertCanPublishActiveSlot(
  viewer: Viewer,
  offer: { paidByPaymentId: string | null },
) {
  if (offer.paidByPaymentId) return; // publication unitaire déjà payée
  const entitlements = await getEntitlements(viewer);
  const quota = entitlements.quotas.JOB_POSTS_ACTIVE_MAX;
  if (!quota) return;
  if (quota.limit >= 0 && quota.used >= quota.limit) {
    throw new PlanRequiredError("Vous avez atteint le nombre d'offres actives de votre formule.", {
      feature: "JOB_POSTS_ACTIVE_MAX",
      quotaKey: "JOB_POSTS_ACTIVE_MAX",
      limit: quota.limit,
      used: quota.used,
      alternatives: ["JOB_POST_SINGLE", "RECRUITER_SME"],
    });
  }
}

export async function publishOffer(viewer: Viewer, offerId: string) {
  const offer = await requireOrgOffer(viewer, offerId);
  if (!canPublishFrom(offer.status)) {
    assertOfferTransition(offer.status, "PUBLISHED");
  }

  await assertCanPublishActiveSlot(viewer, offer);

  const requiresReview = await getAppSetting<boolean>("moderation.offerRequiresReview", true);
  const orgVerified = offer.organization.verificationStatus === "VERIFIED";
  const nextStatus =
    requiresReview && !orgVerified ? ("PENDING_REVIEW" as const) : ("PUBLISHED" as const);

  if (offer.status === "DRAFT") {
    assertOfferTransition("DRAFT", nextStatus);
  } else if (offer.status === "SUSPENDED") {
    assertOfferTransition("SUSPENDED", "PUBLISHED");
  }

  const durationDays = await getAppSetting<number>("offers.defaultDurationDays", 30);
  const now = new Date();
  const expiresAt = new Date(now);
  expiresAt.setUTCDate(expiresAt.getUTCDate() + durationDays);

  const finalStatus = offer.status === "SUSPENDED" ? ("PUBLISHED" as const) : nextStatus;

  const updated = await prisma.offer.update({
    where: { id: offerId },
    data: {
      status: finalStatus,
      publishedAt: finalStatus === "PUBLISHED" ? (offer.publishedAt ?? now) : offer.publishedAt,
      expiresAt: finalStatus === "PUBLISHED" ? (offer.expiresAt ?? expiresAt) : offer.expiresAt,
    },
  });

  if (finalStatus === "PUBLISHED" && updated.diffusionMode === "PUBLIC_TARGETED") {
    void notifyCompatibleCandidates(updated.id);
  }

  return {
    id: updated.id,
    status: updated.status,
    publishedAt: updated.publishedAt?.toISOString() ?? null,
    expiresAt: updated.expiresAt?.toISOString() ?? null,
  };
}

export async function suspendOffer(viewer: Viewer, offerId: string) {
  const offer = await requireOrgOffer(viewer, offerId);
  assertOfferTransition(offer.status, "SUSPENDED");
  const updated = await prisma.offer.update({
    where: { id: offerId },
    data: { status: "SUSPENDED" },
  });
  return {
    id: updated.id,
    status: updated.status,
    publishedAt: updated.publishedAt?.toISOString() ?? null,
    expiresAt: updated.expiresAt?.toISOString() ?? null,
  };
}

export async function closeOffer(viewer: Viewer, offerId: string) {
  const offer = await requireOrgOffer(viewer, offerId);
  assertOfferTransition(offer.status, "CLOSED");
  const updated = await prisma.offer.update({
    where: { id: offerId },
    data: { status: "CLOSED" },
  });
  return {
    id: updated.id,
    status: updated.status,
    publishedAt: updated.publishedAt?.toISOString() ?? null,
    expiresAt: updated.expiresAt?.toISOString() ?? null,
  };
}

/** Duplique une offre en brouillon (titre suffixé « (copie) »). */
export async function duplicateOffer(viewer: Viewer, offerId: string) {
  const source = await getRecruiterOffer(viewer, offerId);
  return createOffer(viewer, {
    title: `${source.title} (copie)`.slice(0, 200),
    description: source.description,
    opportunityType: source.opportunityType,
    domainId: source.domainId,
    experienceMin: source.experienceMin,
    experienceMax: source.experienceMax,
    qualifications: source.qualifications,
    countryId: source.countryId,
    cityId: source.cityId,
    remote: source.remote,
    mobilityScope: source.mobilityScope,
    startDate: source.startDate,
    deadline: source.deadline,
    requiredDocuments: source.requiredDocuments as CreateOfferBody["requiredDocuments"],
    diffusionMode: source.diffusionMode,
    earlyAccessPremium: source.earlyAccessPremium,
    skills: source.skills.map((s) => ({
      skillId: s.skillId,
      isMandatory: s.isMandatory,
    })),
    languages: source.languages.map((l) => ({
      languageId: l.languageId,
      isMandatory: l.isMandatory,
    })),
  });
}

/** Approuve une offre en revue (admin / org vérifiée rétroactive) — usage interne. */
export async function markOfferPublished(offerId: string) {
  const offer = await prisma.offer.findUniqueOrThrow({ where: { id: offerId } });
  assertOfferTransition(offer.status, "PUBLISHED");
  const durationDays = await getAppSetting<number>("offers.defaultDurationDays", 30);
  const now = new Date();
  const expiresAt = new Date(now);
  expiresAt.setUTCDate(expiresAt.getUTCDate() + durationDays);
  const updated = await prisma.offer.update({
    where: { id: offerId },
    data: {
      status: "PUBLISHED",
      publishedAt: offer.publishedAt ?? now,
      expiresAt: offer.expiresAt ?? expiresAt,
    },
  });
  if (updated.diffusionMode === "PUBLIC_TARGETED") {
    void notifyCompatibleCandidates(updated.id);
  }
  return updated;
}

export function assertRecruiterOwnsOffer(viewer: Viewer, offer: { organizationId: string }): void {
  if (viewer.organizationId !== offer.organizationId) {
    throw new ForbiddenError();
  }
}
