import type { ApplicationStatus } from "@/generated/prisma/client";
import type { z } from "zod";

import { deepLinkApplications } from "@/lib/deep-link";
import type {
  applyOfferBodySchema,
  patchApplicationBodySchema,
  recruiterApplicationsQuerySchema,
} from "@/schemas/offer";
import type { TalentCard } from "@/schemas/talent";
import type { Viewer } from "@/server/auth/viewer";
import { prisma } from "@/server/db";
import { ConflictError, NotFoundError, ValidationError } from "@/server/http/errors";
import { notify } from "@/server/notifications/dispatch";
import { getEntitlements, requireFeature } from "@/server/policies/entitlements";
import { projectCandidate } from "@/server/policies/project-candidate";
import { requireCandidateProfile } from "@/server/services/candidate-helpers";
import { DEFAULT_MATCHING_WEIGHTS, type MatchingWeights } from "@/server/services/matching.service";
import { scoreCandidateAgainstOffer } from "@/server/services/offer-matching";
import {
  APPLICATION_STATUS_LABEL_FR,
  applicationEventLabelFr,
} from "@/server/services/offer-status";
import {
  loadCandidateById,
  loadCandidatesByIds,
  requireOrganizationId,
  resolvePhotoUrl,
  toProjectable,
} from "@/server/services/recruiter-helpers";
import { getAppSetting } from "@/server/services/settings";

type ApplyBody = z.infer<typeof applyOfferBodySchema>;
type PatchBody = z.infer<typeof patchApplicationBodySchema>;
type RecruiterAppsQuery = z.infer<typeof recruiterApplicationsQuerySchema>;

const APPLICATION_TRANSITIONS: Record<ApplicationStatus, ApplicationStatus[]> = {
  SUBMITTED: ["IN_REVIEW", "SHORTLISTED", "INTERVIEW", "REJECTED", "WITHDRAWN"],
  IN_REVIEW: ["SHORTLISTED", "INTERVIEW", "OFFER", "REJECTED", "WITHDRAWN"],
  SHORTLISTED: ["INTERVIEW", "OFFER", "REJECTED", "IN_REVIEW"],
  INTERVIEW: ["OFFER", "REJECTED", "SHORTLISTED"],
  OFFER: ["HIRED", "REJECTED"],
  REJECTED: [],
  HIRED: [],
  WITHDRAWN: [],
};

function assertApplicationTransition(from: ApplicationStatus, to: ApplicationStatus) {
  if (!(APPLICATION_TRANSITIONS[from] ?? []).includes(to)) {
    throw new ConflictError(`Transition de candidature interdite : ${from} → ${to}.`);
  }
}

export async function applyToOffer(viewer: Viewer, offerId: string, body: ApplyBody) {
  const profile = await requireCandidateProfile(viewer);
  const entitlements = await getEntitlements(viewer);
  requireFeature(
    entitlements,
    "APPLY_TO_OFFERS",
    "La candidature aux offres est réservée à Talent Premium.",
  );
  const offer = await prisma.offer.findUnique({
    where: { id: offerId },
    include: {
      skills: { select: { skillId: true, isMandatory: true } },
      languages: { select: { languageId: true, isMandatory: true } },
      organization: { select: { name: true } },
    },
  });

  if (!offer || offer.status !== "PUBLISHED" || offer.diffusionMode === "CONFIDENTIAL") {
    throw new NotFoundError("Offre introuvable.");
  }

  const existing = await prisma.application.findUnique({
    where: {
      offerId_candidateId: { offerId, candidateId: profile.id },
    },
  });
  if (existing) {
    throw new ConflictError("Vous avez déjà candidaté à cette offre.");
  }

  const requiredDocs = Array.isArray(offer.requiredDocuments)
    ? offer.requiredDocuments.map(String)
    : ["CV"];
  let cvDocumentId: string | null = null;
  if (requiredDocs.includes("CV")) {
    const cv = await prisma.candidateDocument.findFirst({
      where: { candidateId: profile.id, kind: "CV", isCurrent: true },
    });
    if (!cv) {
      throw new ValidationError("Un CV est requis pour candidater.", {
        cv: ["Ajoutez un CV à votre profil avant de candidater."],
      });
    }
    cvDocumentId = cv.id;
  }

  const loaded = await loadCandidateById(profile.id);
  if (!loaded) throw new NotFoundError();
  const weights = await getAppSetting<MatchingWeights>(
    "matching.weights",
    DEFAULT_MATCHING_WEIGHTS,
  );
  const match = scoreCandidateAgainstOffer(loaded, offer, weights);

  const application = await prisma.application.create({
    data: {
      offerId,
      candidateId: profile.id,
      cvDocumentId,
      coverMessage: body.coverMessage ?? null,
      matchScore: match.score,
      matchReasons: match.reasons,
      status: "SUBMITTED",
    },
  });

  await prisma.applicationEvent.create({
    data: {
      applicationId: application.id,
      type: "STATUS_CHANGE",
      fromStatus: null,
      toStatus: "SUBMITTED",
      visibleToCandidate: true,
      actorId: viewer.user.id,
    },
  });

  // Notifier le recruteur (owner)
  const owner = await prisma.organizationMember.findFirst({
    where: { organizationId: offer.organizationId, role: "OWNER" },
  });
  if (owner) {
    await notify(
      owner.userId,
      "NEW_APPLICATION",
      {
        title: "Nouvelle candidature",
        body: `Une candidature a été reçue pour « ${offer.title} ».`,
        data: {
          deepLink: deepLinkApplications(application.id),
          applicationId: application.id,
          offerId,
        },
      },
      { skipEmail: true },
    );
  }

  await notify(viewer.user.id, "APPLICATION_STATUS_CHANGED", {
    title: "Candidature envoyée",
    body: `Votre candidature pour « ${offer.title} » a bien été reçue.`,
    data: {
      deepLink: deepLinkApplications(application.id),
      applicationId: application.id,
      offerId,
      status: "SUBMITTED",
    },
  });

  return {
    applicationId: application.id,
    status: application.status,
    matchScore: application.matchScore,
  };
}

export async function listCandidateApplications(
  viewer: Viewer,
  query: { cursor?: string; limit?: number },
) {
  const profile = await requireCandidateProfile(viewer);
  const limit = query.limit ?? 20;

  const [apps, total] = await Promise.all([
    prisma.application.findMany({
      where: {
        candidateId: profile.id,
        ...(query.cursor ? { id: { lt: query.cursor } } : {}),
      },
      orderBy: [{ createdAt: "desc" }, { id: "desc" }],
      take: limit + 1,
      include: {
        offer: {
          include: {
            organization: { select: { name: true } },
            domain: { select: { nameFr: true } },
            city: { select: { nameFr: true } },
          },
        },
        events: {
          where: { visibleToCandidate: true },
          orderBy: { createdAt: "desc" },
          take: 5,
        },
      },
    }),
    prisma.application.count({ where: { candidateId: profile.id } }),
  ]);

  const hasMore = apps.length > limit;
  const page = hasMore ? apps.slice(0, limit) : apps;

  const items = page.map((app) => {
    const cvEvent = app.events.find((e) => e.type === "CV_VIEWED");
    const replyEvent = app.events.find((e) => e.type === "MESSAGE_RECEIVED");
    return {
      id: app.id,
      offerId: app.offerId,
      offerTitle: app.offer.title,
      organizationName: app.offer.organization.name,
      domainNameFr: app.offer.domain?.nameFr ?? null,
      cityNameFr: app.offer.city?.nameFr ?? null,
      opportunityType: app.offer.opportunityType,
      status: app.status,
      statusLabelFr: APPLICATION_STATUS_LABEL_FR[app.status] ?? app.status,
      matchScore: app.matchScore,
      submittedAt: app.createdAt.toISOString(),
      eventSubtitleFr: cvEvent ? applicationEventLabelFr("CV_VIEWED") : null,
      hasRecruiterReply: Boolean(replyEvent),
    };
  });

  return {
    items,
    nextCursor: hasMore ? (page[page.length - 1]?.id ?? null) : null,
    total,
  };
}

export async function getCandidateApplication(viewer: Viewer, applicationId: string) {
  const profile = await requireCandidateProfile(viewer);
  const app = await prisma.application.findFirst({
    where: { id: applicationId, candidateId: profile.id },
    include: {
      offer: {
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
      },
      events: {
        where: { visibleToCandidate: true },
        orderBy: { createdAt: "asc" },
      },
    },
  });
  if (!app) throw new NotFoundError("Candidature introuvable.");

  // Ne jamais exposer recruiterNote
  const cvEvent = app.events.find((e) => e.type === "CV_VIEWED");
  const replyEvent = app.events.find((e) => e.type === "MESSAGE_RECEIVED");

  return {
    id: app.id,
    offerId: app.offerId,
    offerTitle: app.offer.title,
    organizationName: app.offer.organization.name,
    domainNameFr: app.offer.domain?.nameFr ?? null,
    cityNameFr: app.offer.city?.nameFr ?? null,
    opportunityType: app.offer.opportunityType,
    status: app.status,
    statusLabelFr: APPLICATION_STATUS_LABEL_FR[app.status] ?? app.status,
    matchScore: app.matchScore,
    matchReasons: Array.isArray(app.matchReasons) ? (app.matchReasons as string[]) : [],
    submittedAt: app.createdAt.toISOString(),
    coverMessage: app.coverMessage,
    eventSubtitleFr: cvEvent ? applicationEventLabelFr("CV_VIEWED") : null,
    hasRecruiterReply: Boolean(replyEvent),
    events: app.events.map((e) => ({
      id: e.id,
      type: e.type,
      fromStatus: e.fromStatus,
      toStatus: e.toStatus,
      labelFr: applicationEventLabelFr(e.type, e.toStatus),
      createdAt: e.createdAt.toISOString(),
    })),
    offer: {
      id: app.offer.id,
      title: app.offer.title,
      description: app.offer.description,
      opportunityType: app.offer.opportunityType,
      domainId: app.offer.domainId,
      domainNameFr: app.offer.domain?.nameFr ?? null,
      experienceMin: app.offer.experienceMin,
      experienceMax: app.offer.experienceMax,
      qualifications: app.offer.qualifications,
      countryNameFr: app.offer.country?.nameFr ?? null,
      cityNameFr: app.offer.city?.nameFr ?? null,
      remote: app.offer.remote,
      mobilityScope: app.offer.mobilityScope,
      startDate: app.offer.startDate?.toISOString() ?? null,
      deadline: app.offer.deadline?.toISOString() ?? null,
      requiredDocuments: Array.isArray(app.offer.requiredDocuments)
        ? app.offer.requiredDocuments.map(String)
        : ["CV"],
      earlyAccessPremium: app.offer.earlyAccessPremium,
      publishedAt: app.offer.publishedAt?.toISOString() ?? null,
      organizationName: app.offer.organization.name,
      organizationVerified: app.offer.organization.verificationStatus === "VERIFIED",
      skills: app.offer.skills.map((s) => ({
        skillId: s.skill.id,
        nameFr: s.skill.nameFr,
        nameEn: s.skill.nameEn,
        isMandatory: s.isMandatory,
      })),
      languages: app.offer.languages.map((l) => ({
        languageId: l.language.id,
        nameFr: l.language.nameFr,
        nameEn: l.language.nameEn,
        isMandatory: l.isMandatory,
      })),
    },
  };
}

export async function withdrawApplication(viewer: Viewer, applicationId: string) {
  const profile = await requireCandidateProfile(viewer);
  const app = await prisma.application.findFirst({
    where: { id: applicationId, candidateId: profile.id },
  });
  if (!app) throw new NotFoundError("Candidature introuvable.");
  assertApplicationTransition(app.status, "WITHDRAWN");

  await prisma.$transaction(async (tx) => {
    await tx.application.update({
      where: { id: applicationId },
      data: { status: "WITHDRAWN" },
    });
    await tx.applicationEvent.create({
      data: {
        applicationId,
        type: "STATUS_CHANGE",
        fromStatus: app.status,
        toStatus: "WITHDRAWN",
        visibleToCandidate: true,
        actorId: viewer.user.id,
      },
    });
  });

  return { id: applicationId, status: "WITHDRAWN" as const };
}

export async function listOfferApplications(
  viewer: Viewer,
  offerId: string,
  query: RecruiterAppsQuery,
) {
  const organizationId = requireOrganizationId(viewer);
  const offer = await prisma.offer.findFirst({
    where: { id: offerId, organizationId },
  });
  if (!offer) throw new NotFoundError("Offre introuvable.");

  const entitlements = await getEntitlements(viewer);
  const limit = query.limit ?? 20;

  const apps = await prisma.application.findMany({
    where: {
      offerId,
      ...(query.status ? { status: query.status } : {}),
      ...(query.minScore != null ? { matchScore: { gte: query.minScore } } : {}),
      ...(query.cursor ? { id: { lt: query.cursor } } : {}),
    },
    orderBy:
      query.sort === "recent"
        ? [{ createdAt: "desc" }, { id: "desc" }]
        : [{ matchScore: "desc" }, { id: "desc" }],
    take: limit + 1,
  });

  const hasMore = apps.length > limit;
  const page = hasMore ? apps.slice(0, limit) : apps;
  const loaded = await loadCandidatesByIds(page.map((a) => a.candidateId));
  const byId = new Map(loaded.map((c) => [c.id, c]));

  const items = [];
  for (const app of page) {
    const candidate = byId.get(app.candidateId);
    if (!candidate) continue;
    const photoUrl = await resolvePhotoUrl(candidate.photoKey);
    const talent = projectCandidate(toProjectable(candidate), {
      level: "CARD",
      viewerEntitlements: entitlements,
      photoUrl,
      matchScore: app.matchScore,
      matchReasons: Array.isArray(app.matchReasons) ? (app.matchReasons as string[]) : [],
    }) as TalentCard;

    items.push({
      id: app.id,
      status: app.status,
      matchScore: app.matchScore,
      matchReasons: Array.isArray(app.matchReasons) ? (app.matchReasons as string[]) : [],
      coverMessage: app.coverMessage,
      recruiterNote: app.recruiterNote,
      submittedAt: app.createdAt.toISOString(),
      talent,
    });
  }

  return {
    items,
    nextCursor: hasMore ? (page[page.length - 1]?.id ?? null) : null,
  };
}

export async function patchApplication(viewer: Viewer, applicationId: string, body: PatchBody) {
  const organizationId = requireOrganizationId(viewer);
  const app = await prisma.application.findFirst({
    where: { id: applicationId, offer: { organizationId } },
    include: {
      offer: { select: { title: true } },
      candidate: { select: { userId: true } },
    },
  });
  if (!app) throw new NotFoundError("Candidature introuvable.");

  let nextStatus = app.status;
  if (body.status && body.status !== app.status) {
    assertApplicationTransition(app.status, body.status);
    nextStatus = body.status;
  }

  // SHORTLISTED : visible candidat mais libellé « En examen »
  const visibleStatusChange =
    body.status !== undefined && body.status !== app.status
      ? body.status !== "SHORTLISTED"
        ? true
        : true
      : false;

  await prisma.$transaction(async (tx) => {
    await tx.application.update({
      where: { id: applicationId },
      data: {
        ...(body.status ? { status: body.status } : {}),
        ...(body.recruiterNote !== undefined ? { recruiterNote: body.recruiterNote } : {}),
      },
    });

    if (body.status && body.status !== app.status) {
      await tx.applicationEvent.create({
        data: {
          applicationId,
          type: "STATUS_CHANGE",
          fromStatus: app.status,
          toStatus: body.status,
          visibleToCandidate: visibleStatusChange,
          actorId: viewer.user.id,
        },
      });
    }

    if (body.recruiterNote !== undefined && body.recruiterNote !== app.recruiterNote) {
      await tx.applicationEvent.create({
        data: {
          applicationId,
          type: "NOTE",
          visibleToCandidate: false,
          actorId: viewer.user.id,
          metadata: { note: body.recruiterNote },
        },
      });
    }
  });

  if (body.status && body.status !== app.status) {
    await notify(app.candidate.userId, "APPLICATION_STATUS_CHANGED", {
      title: "Mise à jour de candidature",
      body: `Votre candidature pour « ${app.offer.title} » : ${APPLICATION_STATUS_LABEL_FR[body.status] ?? body.status}.`,
      data: {
        deepLink: deepLinkApplications(applicationId),
        applicationId,
        offerId: app.offerId,
        status: body.status,
      },
    });
  }

  return {
    id: applicationId,
    status: nextStatus,
    recruiterNote: body.recruiterNote !== undefined ? body.recruiterNote : app.recruiterNote,
    suggestOpenConversation: body.status === "INTERVIEW",
  };
}
