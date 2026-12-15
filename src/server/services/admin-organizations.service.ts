import type { PlanInterval, Prisma } from "@/generated/prisma/client";

import { toCsv } from "@/lib/csv";
import { currentPeriodKey } from "@/lib/period";
import { buildAdminOffsetPage, type AdminCsvExport } from "@/schemas/admin-common";
import type {
  AdminOrganizationDetail,
  AdminOrganizationsListQuery,
  AdminOrganizationsListResponse,
} from "@/schemas/admin-organizations";
import type { Viewer } from "@/server/auth/viewer";
import { prisma } from "@/server/db";
import { ConflictError, NotFoundError, ValidationError } from "@/server/http/errors";
import { notify } from "@/server/notifications/dispatch";
import { assertAdminPlus, assertModeratorPlus } from "@/server/services/admin-guards";
import { audit } from "@/server/services/audit";

type AuditCtx = { request?: Request; requestId?: string };

function buildWhere(query: AdminOrganizationsListQuery): Prisma.OrganizationWhereInput {
  const where: Prisma.OrganizationWhereInput = {};
  if (query.verificationStatus) {
    where.verificationStatus = query.verificationStatus;
  }
  if (query.q) {
    where.name = { contains: query.q, mode: "insensitive" };
  }
  return where;
}

function addPeriod(from: Date, interval: PlanInterval, extendDays?: number): Date {
  if (extendDays) {
    return new Date(from.getTime() + extendDays * 24 * 60 * 60 * 1000);
  }
  const end = new Date(from);
  if (interval === "YEAR") {
    end.setUTCFullYear(end.getUTCFullYear() + 1);
  } else {
    end.setUTCMonth(end.getUTCMonth() + 1);
  }
  return end;
}

export async function listAdminOrganizations(
  viewer: Viewer,
  query: AdminOrganizationsListQuery,
): Promise<AdminOrganizationsListResponse> {
  assertModeratorPlus(viewer);
  const where = buildWhere(query);
  const skip = (query.page - 1) * query.limit;

  const [total, rows] = await Promise.all([
    prisma.organization.count({ where }),
    prisma.organization.findMany({
      where,
      orderBy: query.sort === "name" ? { name: query.order } : { createdAt: query.order },
      skip,
      take: query.limit,
      include: {
        sectorDomain: { select: { nameFr: true } },
        country: { select: { nameFr: true } },
        _count: { select: { members: true, offers: true } },
        subscriptions: {
          where: { status: "ACTIVE" },
          take: 1,
          include: { plan: { select: { code: true, nameFr: true } } },
          orderBy: { currentPeriodEnd: "desc" },
        },
      },
    }),
  ]);

  return buildAdminOffsetPage(
    rows.map((o) => {
      const sub = o.subscriptions[0];
      return {
        id: o.id,
        name: o.name,
        sectorLabel: o.sectorDomain?.nameFr ?? null,
        countryLabel: o.country?.nameFr ?? null,
        verificationStatus: o.verificationStatus,
        planCode: sub?.plan.code ?? null,
        planNameFr: sub?.plan.nameFr ?? null,
        membersCount: o._count.members,
        offersCount: o._count.offers,
        createdAt: o.createdAt.toISOString(),
      };
    }),
    total,
    query.page,
    query.limit,
  );
}

export async function getAdminOrganization(
  viewer: Viewer,
  organizationId: string,
): Promise<AdminOrganizationDetail> {
  assertModeratorPlus(viewer);

  const org = await prisma.organization.findUnique({
    where: { id: organizationId },
    include: {
      sectorDomain: { select: { nameFr: true } },
      country: { select: { nameFr: true } },
      city: { select: { nameFr: true } },
      members: {
        include: {
          user: { select: { id: true, name: true, email: true, status: true } },
        },
      },
      subscriptions: {
        orderBy: { createdAt: "desc" },
        take: 1,
        include: { plan: { select: { code: true, nameFr: true, quotas: true } } },
      },
      offers: {
        orderBy: { createdAt: "desc" },
        take: 50,
        select: { id: true, title: true, status: true, createdAt: true },
      },
    },
  });

  if (!org) throw new NotFoundError("Organisation introuvable.");

  const activeSub =
    org.subscriptions.find((s) => s.status === "ACTIVE") ?? org.subscriptions[0] ?? null;

  const payments = await prisma.payment.findMany({
    where: {
      subscription: { organizationId },
    },
    orderBy: { createdAt: "desc" },
    take: 30,
    select: {
      id: true,
      amount: true,
      currency: true,
      status: true,
      paidAt: true,
      createdAt: true,
    },
  });

  const periodKey = currentPeriodKey();
  const counters = await prisma.usageCounter.findMany({
    where: {
      subjectType: "ORGANIZATION",
      subjectId: organizationId,
      periodKey,
    },
  });
  const usedByKey = new Map(counters.map((c) => [c.quotaKey, c.count]));

  const quotas =
    activeSub?.plan.quotas.map((q) => ({
      key: q.key,
      limit: q.value,
      used: usedByKey.get(q.key) ?? 0,
    })) ?? [];

  const [contactTotal, contactAccepted] = await Promise.all([
    prisma.contactRequest.count({ where: { organizationId } }),
    prisma.contactRequest.count({
      where: { organizationId, status: "ACCEPTED" },
    }),
  ]);

  const reports = await prisma.report.findMany({
    where: { targetType: "ORGANIZATION", targetId: organizationId },
    orderBy: { createdAt: "desc" },
    take: 50,
    select: { id: true, reason: true, status: true, createdAt: true },
  });

  const recruiterPlans = await prisma.plan.findMany({
    where: { audience: "RECRUITER", isActive: true },
    orderBy: { sortOrder: "asc" },
    select: { id: true, code: true, nameFr: true, interval: true },
  });

  return {
    id: org.id,
    name: org.name,
    website: org.website,
    description: org.description,
    professionalEmailDomain: org.professionalEmailDomain,
    sectorLabel: org.sectorDomain?.nameFr ?? null,
    countryLabel: org.country?.nameFr ?? null,
    cityLabel: org.city?.nameFr ?? null,
    verificationStatus: org.verificationStatus,
    createdAt: org.createdAt.toISOString(),
    updatedAt: org.updatedAt.toISOString(),
    members: org.members.map((m) => ({
      userId: m.user.id,
      name: m.user.name,
      email: m.user.email,
      role: m.role,
      status: m.user.status,
    })),
    subscription: activeSub
      ? {
          id: activeSub.id,
          status: activeSub.status,
          planCode: activeSub.plan.code,
          planNameFr: activeSub.plan.nameFr,
          currentPeriodStart: activeSub.currentPeriodStart.toISOString(),
          currentPeriodEnd: activeSub.currentPeriodEnd.toISOString(),
          cancelAtPeriodEnd: activeSub.cancelAtPeriodEnd,
        }
      : null,
    payments: payments.map((p) => ({
      id: p.id,
      amount: p.amount,
      currency: p.currency,
      status: p.status,
      paidAt: p.paidAt?.toISOString() ?? null,
      createdAt: p.createdAt.toISOString(),
    })),
    offers: org.offers.map((o) => ({
      id: o.id,
      title: o.title,
      status: o.status,
      createdAt: o.createdAt.toISOString(),
    })),
    quotas,
    contactStats: {
      total: contactTotal,
      accepted: contactAccepted,
      acceptanceRate:
        contactTotal > 0 ? Math.round((contactAccepted / contactTotal) * 1000) / 10 : null,
    },
    reports: reports.map((r) => ({
      id: r.id,
      reason: r.reason,
      status: r.status,
      createdAt: r.createdAt.toISOString(),
    })),
    recruiterPlans,
  };
}

export async function exportAdminOrganizationsCsv(
  viewer: Viewer,
  query: AdminOrganizationsListQuery,
  ctx: AuditCtx = {},
): Promise<AdminCsvExport> {
  assertModeratorPlus(viewer);
  const where = buildWhere(query);
  const rows = await prisma.organization.findMany({
    where,
    orderBy: query.sort === "name" ? { name: query.order } : { createdAt: query.order },
    take: 10_000,
    include: {
      sectorDomain: { select: { nameFr: true } },
      country: { select: { nameFr: true } },
      _count: { select: { members: true, offers: true } },
      subscriptions: {
        where: { status: "ACTIVE" },
        take: 1,
        include: { plan: { select: { code: true } } },
      },
    },
  });

  const csv = toCsv(
    [
      "id",
      "name",
      "sector",
      "country",
      "verificationStatus",
      "planCode",
      "membersCount",
      "offersCount",
      "createdAt",
    ],
    rows.map((o) => [
      o.id,
      o.name,
      o.sectorDomain?.nameFr ?? "",
      o.country?.nameFr ?? "",
      o.verificationStatus,
      o.subscriptions[0]?.plan.code ?? "",
      o._count.members,
      o._count.offers,
      o.createdAt.toISOString(),
    ]),
  );

  await audit(
    { viewer, request: ctx.request, requestId: ctx.requestId },
    "ORGANIZATIONS_EXPORTED",
    { type: "Organization" },
    { count: rows.length },
  );

  const stamp = new Date().toISOString().slice(0, 10);
  return { csv, fileName: `organisations-${stamp}.csv` };
}

async function notifyOrgMembers(organizationId: string, title: string, body: string) {
  const members = await prisma.organizationMember.findMany({
    where: { organizationId },
    select: { userId: true },
  });
  await Promise.all(
    members.map((m) =>
      notify(m.userId, "PROFILE_STATUS_CHANGED", {
        title,
        body,
        data: { organizationId },
      }),
    ),
  );
}

export async function verifyOrganization(
  viewer: Viewer,
  organizationId: string,
  reason: string,
  ctx: AuditCtx = {},
) {
  assertModeratorPlus(viewer);
  const org = await prisma.organization.findUnique({ where: { id: organizationId } });
  if (!org) throw new NotFoundError("Organisation introuvable.");
  if (org.verificationStatus === "VERIFIED") {
    throw new ConflictError("Organisation déjà vérifiée.");
  }

  await prisma.organization.update({
    where: { id: organizationId },
    data: { verificationStatus: "VERIFIED" },
  });

  await audit(
    { viewer, request: ctx.request, requestId: ctx.requestId },
    "ORGANIZATION_VERIFIED",
    { type: "Organization", id: organizationId },
    { reason },
  );

  await notifyOrgMembers(
    organizationId,
    "Organisation vérifiée",
    `Votre organisation « ${org.name} » a été vérifiée. Motif : ${reason}`,
  );

  return { verificationStatus: "VERIFIED" as const };
}

export async function rejectOrganization(
  viewer: Viewer,
  organizationId: string,
  reason: string,
  ctx: AuditCtx = {},
) {
  assertModeratorPlus(viewer);
  const org = await prisma.organization.findUnique({ where: { id: organizationId } });
  if (!org) throw new NotFoundError("Organisation introuvable.");

  await prisma.organization.update({
    where: { id: organizationId },
    data: { verificationStatus: "REJECTED" },
  });

  await audit(
    { viewer, request: ctx.request, requestId: ctx.requestId },
    "ORGANIZATION_REJECTED",
    { type: "Organization", id: organizationId },
    { reason },
  );

  await notifyOrgMembers(
    organizationId,
    "Vérification refusée",
    `La vérification de « ${org.name} » a été refusée. Motif : ${reason}`,
  );

  return { verificationStatus: "REJECTED" as const };
}

export async function suspendOrganization(
  viewer: Viewer,
  organizationId: string,
  reason: string,
  ctx: AuditCtx = {},
) {
  assertModeratorPlus(viewer);
  const org = await prisma.organization.findUnique({
    where: { id: organizationId },
    include: { members: { select: { userId: true } } },
  });
  if (!org) throw new NotFoundError("Organisation introuvable.");

  const memberIds = org.members.map((m) => m.userId);

  await prisma.$transaction(async (tx) => {
    if (memberIds.length > 0) {
      await tx.user.updateMany({
        where: { id: { in: memberIds } },
        data: { status: "SUSPENDED" },
      });
      await tx.session.deleteMany({ where: { userId: { in: memberIds } } });
    }
    await tx.offer.updateMany({
      where: { organizationId, status: "PUBLISHED" },
      data: { status: "SUSPENDED" },
    });
  });

  await audit(
    { viewer, request: ctx.request, requestId: ctx.requestId },
    "ORGANIZATION_SUSPENDED",
    { type: "Organization", id: organizationId },
    { reason, memberIds },
  );

  await notifyOrgMembers(
    organizationId,
    "Organisation suspendue",
    `L'organisation « ${org.name} » a été suspendue. Motif : ${reason}`,
  );

  return { suspended: true as const };
}

export async function grantOrExtendSubscription(
  viewer: Viewer,
  organizationId: string,
  input: { planId: string; reason: string; extendDays?: number },
  ctx: AuditCtx = {},
) {
  assertAdminPlus(viewer);
  if (!input.reason.trim()) {
    throw new ValidationError("Motif requis.", { reason: ["Motif requis."] });
  }

  const org = await prisma.organization.findUnique({ where: { id: organizationId } });
  if (!org) throw new NotFoundError("Organisation introuvable.");

  const plan = await prisma.plan.findUnique({ where: { id: input.planId } });
  if (!plan || plan.audience !== "RECRUITER") {
    throw new NotFoundError("Plan recruteur introuvable.");
  }

  const now = new Date();
  const existing = await prisma.subscription.findFirst({
    where: { organizationId, status: "ACTIVE" },
    orderBy: { currentPeriodEnd: "desc" },
  });

  const periodStart =
    existing && existing.currentPeriodEnd > now ? existing.currentPeriodStart : now;
  const baseEnd = existing && existing.currentPeriodEnd > now ? existing.currentPeriodEnd : now;
  const periodEnd = addPeriod(
    existing && existing.currentPeriodEnd > now ? baseEnd : now,
    plan.interval,
    input.extendDays,
  );

  const subscription = await prisma.$transaction(async (tx) => {
    if (existing) {
      return tx.subscription.update({
        where: { id: existing.id },
        data: {
          planId: plan.id,
          status: "ACTIVE",
          currentPeriodStart: periodStart,
          currentPeriodEnd: periodEnd,
          cancelAtPeriodEnd: false,
        },
      });
    }
    return tx.subscription.create({
      data: {
        organizationId,
        planId: plan.id,
        status: "ACTIVE",
        currentPeriodStart: now,
        currentPeriodEnd: periodEnd,
      },
    });
  });

  await audit(
    { viewer, request: ctx.request, requestId: ctx.requestId },
    "SUBSCRIPTION_GRANTED",
    { type: "Subscription", id: subscription.id },
    {
      organizationId,
      planId: plan.id,
      planCode: plan.code,
      reason: input.reason,
      extendDays: input.extendDays ?? null,
      currentPeriodEnd: periodEnd.toISOString(),
    },
  );

  await notifyOrgMembers(
    organizationId,
    "Abonnement mis à jour",
    `Un administrateur a activé ou prolongé l'abonnement « ${plan.nameFr} » pour « ${org.name} ». Motif : ${input.reason}`,
  );

  return {
    subscriptionId: subscription.id,
    planCode: plan.code,
    currentPeriodEnd: periodEnd.toISOString(),
  };
}
