import type { Prisma } from "@/generated/prisma/client";

import { buildAdminOffsetPage } from "@/schemas/admin-common";
import type {
  AdminModerationOffersQuery,
  AdminModerationOverview,
  AdminModerationProfilesQuery,
  AdminModerationProfilesResponse,
  AdminModerationReportsQuery,
  AdminModerationReportsResponse,
} from "@/schemas/admin-moderation";
import type { Viewer } from "@/server/auth/viewer";
import { prisma } from "@/server/db";
import { ConflictError, NotFoundError } from "@/server/http/errors";
import { notify } from "@/server/notifications/dispatch";
import { assertModeratorPlus } from "@/server/services/admin-guards";
import { audit } from "@/server/services/audit";
import { adminPublishOffer, adminRejectOffer } from "@/server/services/admin-offers.service";
import { afterCandidateMutation } from "@/server/services/candidate-helpers";

type AuditCtx = { request?: Request; requestId?: string };

export async function getModerationOverview(viewer: Viewer): Promise<AdminModerationOverview> {
  assertModeratorPlus(viewer);
  const [pendingProfiles, pendingOffers, openReports] = await Promise.all([
    prisma.candidateProfile.count({ where: { moderationStatus: "PENDING" } }),
    prisma.offer.count({ where: { status: "PENDING_REVIEW" } }),
    prisma.report.count({ where: { status: { in: ["OPEN", "IN_REVIEW"] } } }),
  ]);
  return { pendingProfiles, pendingOffers, openReports };
}

export async function listModerationProfiles(
  viewer: Viewer,
  query: AdminModerationProfilesQuery,
): Promise<AdminModerationProfilesResponse> {
  assertModeratorPlus(viewer);
  const where: Prisma.CandidateProfileWhereInput = {
    moderationStatus: "PENDING",
    ...(query.q
      ? {
          OR: [
            { firstName: { contains: query.q, mode: "insensitive" } },
            { lastName: { contains: query.q, mode: "insensitive" } },
            { headline: { contains: query.q, mode: "insensitive" } },
            { user: { email: { contains: query.q, mode: "insensitive" } } },
          ],
        }
      : {}),
  };
  const skip = (query.page - 1) * query.limit;
  const orderBy: Prisma.CandidateProfileOrderByWithRelationInput =
    query.sort === "completeness"
      ? { completeness: query.order }
      : query.sort === "updatedAt"
        ? { updatedAt: query.order }
        : { createdAt: query.order };

  const [total, rows] = await Promise.all([
    prisma.candidateProfile.count({ where }),
    prisma.candidateProfile.findMany({
      where,
      orderBy,
      skip,
      take: query.limit,
      include: {
        user: { select: { email: true } },
        primaryDomain: { select: { nameFr: true } },
      },
    }),
  ]);

  return buildAdminOffsetPage(
    rows.map((c) => ({
      id: c.id,
      userId: c.userId,
      firstName: c.firstName,
      lastName: c.lastName,
      headline: c.headline,
      email: c.user.email,
      domainLabel: c.primaryDomain?.nameFr ?? null,
      completeness: c.completeness,
      moderationNote: c.moderationNote,
      updatedAt: c.updatedAt.toISOString(),
      createdAt: c.createdAt.toISOString(),
    })),
    total,
    query.page,
    query.limit,
  );
}

export async function approveCandidateProfile(
  viewer: Viewer,
  candidateId: string,
  ctx: AuditCtx = {},
) {
  assertModeratorPlus(viewer);
  const profile = await prisma.candidateProfile.findUnique({
    where: { id: candidateId },
  });
  if (!profile) throw new NotFoundError("Profil introuvable.");
  if (profile.moderationStatus !== "PENDING") {
    throw new ConflictError("Ce profil n'est pas en attente de modération.");
  }

  await prisma.candidateProfile.update({
    where: { id: candidateId },
    data: {
      moderationStatus: "APPROVED",
      moderationNote: null,
      isSearchable: profile.isActive ? true : profile.isSearchable,
      publishedAt: profile.publishedAt ?? new Date(),
    },
  });
  await afterCandidateMutation(candidateId, profile.userId, { significant: false });

  await audit({ viewer, request: ctx.request, requestId: ctx.requestId }, "PROFILE_APPROVED", {
    type: "CandidateProfile",
    id: candidateId,
  });

  await notify(profile.userId, "PROFILE_STATUS_CHANGED", {
    title: "Profil approuvé",
    body: "Votre profil a été validé et peut apparaître dans les recherches.",
    data: { moderationStatus: "APPROVED" },
  });

  return { moderationStatus: "APPROVED" as const };
}

export async function rejectCandidateProfile(
  viewer: Viewer,
  candidateId: string,
  reason: string,
  ctx: AuditCtx = {},
) {
  assertModeratorPlus(viewer);
  const profile = await prisma.candidateProfile.findUnique({
    where: { id: candidateId },
  });
  if (!profile) throw new NotFoundError("Profil introuvable.");
  if (profile.moderationStatus !== "PENDING") {
    throw new ConflictError("Ce profil n'est pas en attente de modération.");
  }

  await prisma.candidateProfile.update({
    where: { id: candidateId },
    data: {
      moderationStatus: "REJECTED",
      moderationNote: reason,
      isSearchable: false,
    },
  });
  await afterCandidateMutation(candidateId, profile.userId, { significant: false });

  await audit(
    { viewer, request: ctx.request, requestId: ctx.requestId },
    "PROFILE_REJECTED",
    { type: "CandidateProfile", id: candidateId },
    { reason },
  );

  await notify(profile.userId, "PROFILE_STATUS_CHANGED", {
    title: "Profil non validé",
    body: `Votre profil n'a pas été validé. Motif : ${reason}`,
    data: { moderationStatus: "REJECTED", reason },
  });

  return { moderationStatus: "REJECTED" as const };
}

export async function requestCandidateCorrection(
  viewer: Viewer,
  candidateId: string,
  reason: string,
  ctx: AuditCtx = {},
) {
  assertModeratorPlus(viewer);
  const profile = await prisma.candidateProfile.findUnique({
    where: { id: candidateId },
  });
  if (!profile) throw new NotFoundError("Profil introuvable.");
  if (profile.moderationStatus !== "PENDING") {
    throw new ConflictError("Ce profil n'est pas en attente de modération.");
  }

  await prisma.candidateProfile.update({
    where: { id: candidateId },
    data: {
      moderationStatus: "PENDING",
      moderationNote: reason,
      isSearchable: false,
    },
  });

  await audit(
    { viewer, request: ctx.request, requestId: ctx.requestId },
    "PROFILE_CORRECTION_REQUESTED",
    { type: "CandidateProfile", id: candidateId },
    { reason },
  );

  await notify(profile.userId, "PROFILE_STATUS_CHANGED", {
    title: "Correction demandée",
    body: `Merci de mettre à jour votre profil. Motif : ${reason}`,
    data: { moderationStatus: "PENDING", reason },
  });

  return { moderationStatus: "PENDING" as const };
}

export async function listModerationOffers(viewer: Viewer, query: AdminModerationOffersQuery) {
  assertModeratorPlus(viewer);
  const where: Prisma.OfferWhereInput = {
    status: "PENDING_REVIEW",
    ...(query.q
      ? {
          OR: [
            { title: { contains: query.q, mode: "insensitive" } },
            { organization: { name: { contains: query.q, mode: "insensitive" } } },
          ],
        }
      : {}),
  };
  const skip = (query.page - 1) * query.limit;

  const [total, rows] = await Promise.all([
    prisma.offer.count({ where }),
    prisma.offer.findMany({
      where,
      orderBy: query.sort === "title" ? { title: query.order } : { createdAt: query.order },
      skip,
      take: query.limit,
      include: {
        organization: { select: { id: true, name: true, verificationStatus: true } },
        domain: { select: { nameFr: true } },
      },
    }),
  ]);

  return buildAdminOffsetPage(
    rows.map((o) => ({
      id: o.id,
      title: o.title,
      organizationId: o.organization.id,
      organizationName: o.organization.name,
      orgVerified: o.organization.verificationStatus === "VERIFIED",
      domainLabel: o.domain?.nameFr ?? null,
      createdAt: o.createdAt.toISOString(),
    })),
    total,
    query.page,
    query.limit,
  );
}

export async function moderationApproveOffer(
  viewer: Viewer,
  offerId: string,
  reason: string,
  ctx: AuditCtx = {},
) {
  return adminPublishOffer(viewer, offerId, reason, ctx);
}

export async function moderationRejectOffer(
  viewer: Viewer,
  offerId: string,
  reason: string,
  ctx: AuditCtx = {},
) {
  return adminRejectOffer(viewer, offerId, reason, ctx);
}

export async function listModerationReports(
  viewer: Viewer,
  query: AdminModerationReportsQuery,
): Promise<AdminModerationReportsResponse> {
  assertModeratorPlus(viewer);
  const where: Prisma.ReportWhereInput = {
    status: query.status ?? { in: ["OPEN", "IN_REVIEW"] },
  };
  const skip = (query.page - 1) * query.limit;

  const [total, rows] = await Promise.all([
    prisma.report.count({ where }),
    prisma.report.findMany({
      where,
      orderBy: { createdAt: query.order },
      skip,
      take: query.limit,
      include: { reporter: { select: { email: true } } },
    }),
  ]);

  return buildAdminOffsetPage(
    rows.map((r) => ({
      id: r.id,
      targetType: r.targetType,
      targetId: r.targetId,
      reason: r.reason,
      details: r.details,
      status: r.status,
      reporterEmail: r.reporter.email,
      createdAt: r.createdAt.toISOString(),
      handledAt: r.handledAt?.toISOString() ?? null,
    })),
    total,
    query.page,
    query.limit,
  );
}

export async function dismissReport(
  viewer: Viewer,
  reportId: string,
  reason: string,
  ctx: AuditCtx = {},
) {
  assertModeratorPlus(viewer);
  const report = await prisma.report.findUnique({ where: { id: reportId } });
  if (!report) throw new NotFoundError("Signalement introuvable.");
  if (report.status === "RESOLVED" || report.status === "DISMISSED") {
    throw new ConflictError("Ce signalement est déjà traité.");
  }

  await prisma.report.update({
    where: { id: reportId },
    data: {
      status: "DISMISSED",
      handledById: viewer.user.id,
      handledAt: new Date(),
    },
  });

  await audit(
    { viewer, request: ctx.request, requestId: ctx.requestId },
    "REPORT_DISMISSED",
    { type: "Report", id: reportId },
    { reason, targetType: report.targetType, targetId: report.targetId },
  );

  return { status: "DISMISSED" as const };
}

export async function resolveReport(
  viewer: Viewer,
  reportId: string,
  reason: string,
  ctx: AuditCtx = {},
) {
  assertModeratorPlus(viewer);
  const report = await prisma.report.findUnique({ where: { id: reportId } });
  if (!report) throw new NotFoundError("Signalement introuvable.");
  if (report.status === "RESOLVED" || report.status === "DISMISSED") {
    throw new ConflictError("Ce signalement est déjà traité.");
  }

  await prisma.report.update({
    where: { id: reportId },
    data: {
      status: "RESOLVED",
      handledById: viewer.user.id,
      handledAt: new Date(),
    },
  });

  await audit(
    { viewer, request: ctx.request, requestId: ctx.requestId },
    "REPORT_RESOLVED",
    { type: "Report", id: reportId },
    { reason, targetType: report.targetType, targetId: report.targetId },
  );

  return { status: "RESOLVED" as const };
}
