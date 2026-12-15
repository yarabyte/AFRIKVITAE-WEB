import type { Prisma } from "@/generated/prisma/client";

import { toCsv } from "@/lib/csv";
import { buildAdminOffsetPage, type AdminCsvExport } from "@/schemas/admin-common";
import type {
  AdminCandidateDetail,
  AdminCandidatesListQuery,
  AdminCandidatesListResponse,
} from "@/schemas/admin-candidates";
import type { Viewer } from "@/server/auth/viewer";
import { prisma } from "@/server/db";
import { NotFoundError } from "@/server/http/errors";
import { assertModeratorPlus } from "@/server/services/admin-guards";
import { audit } from "@/server/services/audit";
import { createDownloadUrl } from "@/server/storage";

type AuditCtx = { request?: Request; requestId?: string };

function buildWhere(query: AdminCandidatesListQuery): Prisma.CandidateProfileWhereInput {
  const where: Prisma.CandidateProfileWhereInput = {};
  if (query.moderationStatus) where.moderationStatus = query.moderationStatus;
  if (query.q) {
    where.OR = [
      { firstName: { contains: query.q, mode: "insensitive" } },
      { lastName: { contains: query.q, mode: "insensitive" } },
      { headline: { contains: query.q, mode: "insensitive" } },
      { user: { email: { contains: query.q, mode: "insensitive" } } },
    ];
  }
  return where;
}

function orderBy(
  sort: AdminCandidatesListQuery["sort"],
  order: "asc" | "desc",
): Prisma.CandidateProfileOrderByWithRelationInput {
  switch (sort) {
    case "completeness":
      return { completeness: order };
    case "lastName":
      return { lastName: order };
    case "moderationStatus":
      return { moderationStatus: order };
    default:
      return { createdAt: order };
  }
}

export async function listAdminCandidates(
  viewer: Viewer,
  query: AdminCandidatesListQuery,
): Promise<AdminCandidatesListResponse> {
  assertModeratorPlus(viewer);
  const where = buildWhere(query);
  const skip = (query.page - 1) * query.limit;

  const [total, rows] = await Promise.all([
    prisma.candidateProfile.count({ where }),
    prisma.candidateProfile.findMany({
      where,
      orderBy: orderBy(query.sort, query.order),
      skip,
      take: query.limit,
      include: {
        primaryDomain: { select: { nameFr: true } },
        city: { select: { nameFr: true } },
        country: { select: { nameFr: true } },
        badges: { select: { kind: true } },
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
      domainLabel: c.primaryDomain?.nameFr ?? null,
      cityLabel: c.city?.nameFr ?? null,
      countryLabel: c.country?.nameFr ?? null,
      completeness: c.completeness,
      moderationStatus: c.moderationStatus,
      isSearchable: c.isSearchable,
      cvVisibility: c.cvVisibility,
      badges: c.badges.map((b) => b.kind),
      createdAt: c.createdAt.toISOString(),
    })),
    total,
    query.page,
    query.limit,
  );
}

export async function getAdminCandidate(
  viewer: Viewer,
  candidateId: string,
): Promise<AdminCandidateDetail> {
  assertModeratorPlus(viewer);

  const candidate = await prisma.candidateProfile.findUnique({
    where: { id: candidateId },
    include: {
      user: { select: { email: true } },
      primaryDomain: { select: { nameFr: true } },
      city: { select: { nameFr: true } },
      country: { select: { nameFr: true } },
      badges: { select: { kind: true, awardedAt: true } },
      documents: {
        where: { kind: "CV", isCurrent: true },
        take: 1,
        select: { id: true },
      },
      applications: {
        orderBy: { createdAt: "desc" },
        take: 50,
        include: {
          offer: {
            select: {
              title: true,
              organization: { select: { name: true } },
            },
          },
        },
      },
      contactRequests: {
        orderBy: { createdAt: "desc" },
        take: 50,
        include: { organization: { select: { name: true } } },
      },
    },
  });

  if (!candidate) throw new NotFoundError("Candidat introuvable.");

  const reports = await prisma.report.findMany({
    where: { targetType: "CANDIDATE", targetId: candidateId },
    orderBy: { createdAt: "desc" },
    take: 50,
    select: { id: true, reason: true, status: true, createdAt: true },
  });

  return {
    id: candidate.id,
    userId: candidate.userId,
    email: candidate.user.email,
    firstName: candidate.firstName,
    lastName: candidate.lastName,
    headline: candidate.headline,
    summary: candidate.summary,
    yearsExperience: candidate.yearsExperience,
    completeness: candidate.completeness,
    moderationStatus: candidate.moderationStatus,
    moderationNote: candidate.moderationNote,
    isActive: candidate.isActive,
    isSearchable: candidate.isSearchable,
    cvVisibility: candidate.cvVisibility,
    hideExactCity: candidate.hideExactCity,
    availability: candidate.availability,
    domainLabel: candidate.primaryDomain?.nameFr ?? null,
    cityLabel: candidate.city?.nameFr ?? null,
    countryLabel: candidate.country?.nameFr ?? null,
    badges: candidate.badges.map((b) => ({
      kind: b.kind,
      awardedAt: b.awardedAt.toISOString(),
    })),
    hasCurrentCv: candidate.documents.length > 0,
    createdAt: candidate.createdAt.toISOString(),
    updatedAt: candidate.updatedAt.toISOString(),
    applications: candidate.applications.map((a) => ({
      id: a.id,
      offerTitle: a.offer.title,
      organizationName: a.offer.organization.name,
      status: a.status,
      createdAt: a.createdAt.toISOString(),
    })),
    contactRequests: candidate.contactRequests.map((c) => ({
      id: c.id,
      organizationName: c.organization.name,
      status: c.status,
      createdAt: c.createdAt.toISOString(),
    })),
    reports: reports.map((r) => ({
      id: r.id,
      reason: r.reason,
      status: r.status,
      createdAt: r.createdAt.toISOString(),
    })),
  };
}

export async function getAdminCandidateCvUrl(
  viewer: Viewer,
  candidateId: string,
  ctx: AuditCtx = {},
) {
  assertModeratorPlus(viewer);

  const doc = await prisma.candidateDocument.findFirst({
    where: { candidateId, kind: "CV", isCurrent: true },
  });
  if (!doc) throw new NotFoundError("Aucun CV disponible.");

  const { downloadUrl, expiresIn } = await createDownloadUrl(doc.storageKey);

  await audit(
    { viewer, request: ctx.request, requestId: ctx.requestId },
    "CV_DOWNLOADED",
    { type: "CandidateProfile", id: candidateId },
    { storageKey: doc.storageKey, byAdmin: true },
  );

  return {
    downloadUrl,
    expiresIn,
    fileName: doc.fileName,
  };
}

export async function exportAdminCandidatesCsv(
  viewer: Viewer,
  query: AdminCandidatesListQuery,
  ctx: AuditCtx = {},
): Promise<AdminCsvExport> {
  assertModeratorPlus(viewer);
  const where = buildWhere(query);
  const rows = await prisma.candidateProfile.findMany({
    where,
    orderBy: orderBy(query.sort, query.order),
    take: 10_000,
    include: {
      primaryDomain: { select: { nameFr: true } },
      city: { select: { nameFr: true } },
      country: { select: { nameFr: true } },
      user: { select: { email: true } },
      badges: { select: { kind: true } },
    },
  });

  const csv = toCsv(
    [
      "id",
      "email",
      "firstName",
      "lastName",
      "headline",
      "domain",
      "city",
      "country",
      "completeness",
      "moderationStatus",
      "isSearchable",
      "cvVisibility",
      "badges",
      "createdAt",
    ],
    rows.map((c) => [
      c.id,
      c.user.email,
      c.firstName,
      c.lastName,
      c.headline,
      c.primaryDomain?.nameFr ?? "",
      c.city?.nameFr ?? "",
      c.country?.nameFr ?? "",
      c.completeness,
      c.moderationStatus,
      c.isSearchable,
      c.cvVisibility,
      c.badges.map((b) => b.kind).join("|"),
      c.createdAt.toISOString(),
    ]),
  );

  await audit(
    { viewer, request: ctx.request, requestId: ctx.requestId },
    "CANDIDATES_EXPORTED",
    { type: "CandidateProfile" },
    { count: rows.length },
  );

  const stamp = new Date().toISOString().slice(0, 10);
  return { csv, fileName: `candidats-${stamp}.csv` };
}
