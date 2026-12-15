import type { Prisma } from "@/generated/prisma/client";

import { toCsv } from "@/lib/csv";
import { buildAdminOffsetPage, type AdminCsvExport } from "@/schemas/admin-common";
import type {
  AdminOfferDetail,
  AdminOffersListQuery,
  AdminOffersListResponse,
} from "@/schemas/admin-offers";
import type { Viewer } from "@/server/auth/viewer";
import { prisma } from "@/server/db";
import { ConflictError, NotFoundError } from "@/server/http/errors";
import { notify } from "@/server/notifications/dispatch";
import { assertModeratorPlus } from "@/server/services/admin-guards";
import { audit } from "@/server/services/audit";
import { markOfferPublished } from "@/server/services/offer.service";
import { assertOfferTransition } from "@/server/services/offer-status";

type AuditCtx = { request?: Request; requestId?: string };

function buildWhere(query: AdminOffersListQuery): Prisma.OfferWhereInput {
  const where: Prisma.OfferWhereInput = {};
  if (query.status) where.status = query.status;
  if (query.q) {
    where.OR = [
      { title: { contains: query.q, mode: "insensitive" } },
      { organization: { name: { contains: query.q, mode: "insensitive" } } },
    ];
  }
  return where;
}

function orderBy(
  sort: AdminOffersListQuery["sort"],
  order: "asc" | "desc",
): Prisma.OfferOrderByWithRelationInput {
  switch (sort) {
    case "title":
      return { title: order };
    case "publishedAt":
      return { publishedAt: order };
    default:
      return { createdAt: order };
  }
}

export async function listAdminOffers(
  viewer: Viewer,
  query: AdminOffersListQuery,
): Promise<AdminOffersListResponse> {
  assertModeratorPlus(viewer);
  const where = buildWhere(query);
  const skip = (query.page - 1) * query.limit;

  const [total, rows] = await Promise.all([
    prisma.offer.count({ where }),
    prisma.offer.findMany({
      where,
      orderBy: orderBy(query.sort, query.order),
      skip,
      take: query.limit,
      include: {
        organization: { select: { id: true, name: true } },
        domain: { select: { nameFr: true } },
        country: { select: { nameFr: true } },
        _count: { select: { applications: true } },
      },
    }),
  ]);

  return buildAdminOffsetPage(
    rows.map((o) => ({
      id: o.id,
      title: o.title,
      organizationId: o.organization.id,
      organizationName: o.organization.name,
      status: o.status,
      diffusionMode: o.diffusionMode,
      domainLabel: o.domain?.nameFr ?? null,
      countryLabel: o.country?.nameFr ?? null,
      applicationsCount: o._count.applications,
      publishedAt: o.publishedAt?.toISOString() ?? null,
      createdAt: o.createdAt.toISOString(),
    })),
    total,
    query.page,
    query.limit,
  );
}

export async function getAdminOffer(viewer: Viewer, offerId: string): Promise<AdminOfferDetail> {
  assertModeratorPlus(viewer);

  const offer = await prisma.offer.findUnique({
    where: { id: offerId },
    include: {
      organization: { select: { id: true, name: true } },
      createdBy: { select: { id: true, name: true } },
      domain: { select: { nameFr: true } },
      city: { select: { nameFr: true } },
      country: { select: { nameFr: true } },
      applications: {
        orderBy: { createdAt: "desc" },
        take: 50,
        include: {
          candidate: { select: { firstName: true, lastName: true } },
        },
      },
      _count: { select: { applications: true } },
    },
  });

  if (!offer) throw new NotFoundError("Offre introuvable.");

  return {
    id: offer.id,
    title: offer.title,
    description: offer.description,
    opportunityType: offer.opportunityType,
    status: offer.status,
    diffusionMode: offer.diffusionMode,
    organizationId: offer.organization.id,
    organizationName: offer.organization.name,
    createdById: offer.createdBy.id,
    createdByName: offer.createdBy.name,
    domainLabel: offer.domain?.nameFr ?? null,
    cityLabel: offer.city?.nameFr ?? null,
    countryLabel: offer.country?.nameFr ?? null,
    remote: offer.remote,
    experienceMin: offer.experienceMin,
    experienceMax: offer.experienceMax,
    publishedAt: offer.publishedAt?.toISOString() ?? null,
    expiresAt: offer.expiresAt?.toISOString() ?? null,
    createdAt: offer.createdAt.toISOString(),
    updatedAt: offer.updatedAt.toISOString(),
    applicationsCount: offer._count.applications,
    applications: offer.applications.map((a) => ({
      id: a.id,
      candidateName: `${a.candidate.firstName} ${a.candidate.lastName}`,
      status: a.status,
      createdAt: a.createdAt.toISOString(),
    })),
  };
}

export async function exportAdminOffersCsv(
  viewer: Viewer,
  query: AdminOffersListQuery,
  ctx: AuditCtx = {},
): Promise<AdminCsvExport> {
  assertModeratorPlus(viewer);
  const where = buildWhere(query);
  const rows = await prisma.offer.findMany({
    where,
    orderBy: orderBy(query.sort, query.order),
    take: 10_000,
    include: {
      organization: { select: { name: true } },
      domain: { select: { nameFr: true } },
      country: { select: { nameFr: true } },
      _count: { select: { applications: true } },
    },
  });

  const csv = toCsv(
    [
      "id",
      "title",
      "organization",
      "status",
      "diffusionMode",
      "domain",
      "country",
      "applicationsCount",
      "publishedAt",
      "createdAt",
    ],
    rows.map((o) => [
      o.id,
      o.title,
      o.organization.name,
      o.status,
      o.diffusionMode,
      o.domain?.nameFr ?? "",
      o.country?.nameFr ?? "",
      o._count.applications,
      o.publishedAt?.toISOString() ?? "",
      o.createdAt.toISOString(),
    ]),
  );

  await audit(
    { viewer, request: ctx.request, requestId: ctx.requestId },
    "OFFERS_EXPORTED",
    { type: "Offer" },
    { count: rows.length },
  );

  const stamp = new Date().toISOString().slice(0, 10);
  return { csv, fileName: `offres-${stamp}.csv` };
}

async function notifyOfferCreators(offerId: string, title: string, body: string) {
  const offer = await prisma.offer.findUnique({
    where: { id: offerId },
    select: { createdById: true, organizationId: true },
  });
  if (!offer) return;
  await notify(offer.createdById, "PROFILE_STATUS_CHANGED", {
    title,
    body,
    data: { offerId, organizationId: offer.organizationId },
  });
}

export async function adminPublishOffer(
  viewer: Viewer,
  offerId: string,
  reason: string,
  ctx: AuditCtx = {},
) {
  assertModeratorPlus(viewer);
  const offer = await prisma.offer.findUnique({ where: { id: offerId } });
  if (!offer) throw new NotFoundError("Offre introuvable.");
  if (offer.status !== "PENDING_REVIEW" && offer.status !== "SUSPENDED") {
    throw new ConflictError("Seules les offres en validation ou suspendues peuvent être publiées.");
  }

  assertOfferTransition(offer.status, "PUBLISHED");
  await markOfferPublished(offerId);

  await audit(
    { viewer, request: ctx.request, requestId: ctx.requestId },
    "OFFER_PUBLISHED",
    { type: "Offer", id: offerId },
    { reason },
  );

  await notifyOfferCreators(
    offerId,
    "Offre publiée",
    `Votre offre « ${offer.title} » a été publiée. Motif : ${reason}`,
  );

  return { status: "PUBLISHED" as const };
}

export async function adminSuspendOffer(
  viewer: Viewer,
  offerId: string,
  reason: string,
  ctx: AuditCtx = {},
) {
  assertModeratorPlus(viewer);
  const offer = await prisma.offer.findUnique({ where: { id: offerId } });
  if (!offer) throw new NotFoundError("Offre introuvable.");
  assertOfferTransition(offer.status, "SUSPENDED");

  await prisma.offer.update({
    where: { id: offerId },
    data: { status: "SUSPENDED" },
  });

  await audit(
    { viewer, request: ctx.request, requestId: ctx.requestId },
    "OFFER_SUSPENDED",
    { type: "Offer", id: offerId },
    { reason },
  );

  await notifyOfferCreators(
    offerId,
    "Offre suspendue",
    `Votre offre « ${offer.title} » a été suspendue. Motif : ${reason}`,
  );

  return { status: "SUSPENDED" as const };
}

export async function adminRejectOffer(
  viewer: Viewer,
  offerId: string,
  reason: string,
  ctx: AuditCtx = {},
) {
  assertModeratorPlus(viewer);
  const offer = await prisma.offer.findUnique({ where: { id: offerId } });
  if (!offer) throw new NotFoundError("Offre introuvable.");
  if (offer.status !== "PENDING_REVIEW") {
    throw new ConflictError("Seules les offres en validation peuvent être rejetées.");
  }
  assertOfferTransition(offer.status, "DRAFT");

  await prisma.offer.update({
    where: { id: offerId },
    data: { status: "DRAFT" },
  });

  await audit(
    { viewer, request: ctx.request, requestId: ctx.requestId },
    "OFFER_REJECTED",
    { type: "Offer", id: offerId },
    { reason },
  );

  await notifyOfferCreators(
    offerId,
    "Offre refusée",
    `Votre offre « ${offer.title} » a été renvoyée en brouillon. Motif : ${reason}`,
  );

  return { status: "DRAFT" as const };
}
