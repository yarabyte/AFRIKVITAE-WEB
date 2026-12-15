import type { UserRole } from "@/generated/prisma/client";
import { resolveDashboardPeriod, type DashboardPeriod } from "@/lib/period";
import type { AdminStatsQuery, AdminStatsResponse } from "@/schemas/admin-stats";
import type { Viewer } from "@/server/auth/viewer";
import { prisma } from "@/server/db";
import { ForbiddenError, ValidationError } from "@/server/http/errors";

const ADMIN_ROLES: UserRole[] = ["MODERATOR", "ADMIN", "SUPER_ADMIN"];
const REVENUE_ROLES: UserRole[] = ["ADMIN", "SUPER_ADMIN"];

function canViewRevenue(role: UserRole | null): boolean {
  return role !== null && REVENUE_ROLES.includes(role);
}

function assertAdmin(viewer: Viewer): UserRole {
  if (!viewer.role || !ADMIN_ROLES.includes(viewer.role)) {
    throw new ForbiddenError();
  }
  return viewer.role;
}

function parsePeriod(query: AdminStatsQuery): DashboardPeriod {
  try {
    return resolveDashboardPeriod({
      preset: query.preset,
      from: query.from,
      to: query.to,
    });
  } catch (error) {
    throw new ValidationError(error instanceof Error ? error.message : "Période invalide.");
  }
}

function ratioPercent(numerator: number, denominator: number): number | null {
  if (denominator <= 0) return null;
  return Math.round((numerator / denominator) * 1000) / 10;
}

function classifyPaymentRevenue(row: {
  amount: number;
  offerId: string | null;
  audience: "CANDIDATE" | "RECRUITER";
  planCode: string;
}): "recruiters" | "candidates" | "publications" {
  if (row.offerId || row.planCode === "JOB_POST_SINGLE") return "publications";
  if (row.audience === "CANDIDATE") return "candidates";
  return "recruiters";
}

type DayBucket = { date: string; count: number };

function fillDailySeries(fromDate: string, toDate: string, rows: DayBucket[]): DayBucket[] {
  const byDate = new Map(rows.map((r) => [r.date, r.count]));
  const out: DayBucket[] = [];
  let cursor = fromDate;
  while (cursor <= toDate) {
    out.push({ date: cursor, count: byDate.get(cursor) ?? 0 });
    const [y, m, d] = cursor.split("-").map(Number) as [number, number, number];
    const next = new Date(Date.UTC(y, m - 1, d + 1, 12));
    cursor = next.toISOString().slice(0, 10);
  }
  return out;
}

/**
 * Agrégats du tableau de bord admin (CDC §23 / §39).
 * Requêtes groupées Prisma / SQL ; pas de vue matérialisée en V1.
 */
export async function getAdminDashboardStats(
  viewer: Viewer,
  query: AdminStatsQuery,
): Promise<AdminStatsResponse> {
  const role = assertAdmin(viewer);
  const period = parsePeriod(query);
  const showRevenue = canViewRevenue(role);
  const { from, to, fromDate, toDate, preset } = period;

  const [
    candidateSignups,
    profilesCompleteness80,
    profilesCompleteness100,
    activeProfiles,
    recruiterSignups,
    verifiedOrganizations,
    activeSubscriptions,
    paidCandidateUsers,
    paidRecruiterOrgs,
    totalCandidates,
    totalOrganizations,
    searchAppearances,
    profileViews,
    contactsInitiated,
    contactsAccepted,
    offersPublished,
    applicationAgg,
    openReports,
    signupRows,
    domainRows,
    countryRows,
    paymentRows,
  ] = await Promise.all([
    prisma.user.count({
      where: { role: "CANDIDATE", createdAt: { gte: from, lt: to } },
    }),
    prisma.candidateProfile.count({
      where: { completeness: { gte: 80 }, createdAt: { lt: to } },
    }),
    prisma.candidateProfile.count({
      where: { completeness: 100, createdAt: { lt: to } },
    }),
    prisma.candidateProfile.count({
      where: {
        isActive: true,
        isSearchable: true,
        moderationStatus: "APPROVED",
        user: { status: "ACTIVE" },
      },
    }),
    prisma.user.count({
      where: { role: "RECRUITER", createdAt: { gte: from, lt: to } },
    }),
    prisma.organization.count({
      where: { verificationStatus: "VERIFIED" },
    }),
    prisma.subscription.findMany({
      where: { status: "ACTIVE" },
      select: {
        plan: { select: { code: true, nameFr: true, audience: true, isDefaultFree: true } },
      },
    }),
    prisma.subscription.findMany({
      where: {
        status: "ACTIVE",
        candidateUserId: { not: null },
        plan: { isDefaultFree: false, audience: "CANDIDATE" },
      },
      select: { candidateUserId: true },
      distinct: ["candidateUserId"],
    }),
    prisma.subscription.findMany({
      where: {
        status: "ACTIVE",
        organizationId: { not: null },
        plan: { isDefaultFree: false, audience: "RECRUITER" },
      },
      select: { organizationId: true },
      distinct: ["organizationId"],
    }),
    prisma.user.count({ where: { role: "CANDIDATE", status: { not: "DELETED" } } }),
    prisma.organization.count(),
    // Proxy V1 : apparitions en résultats de recherche (pas encore d'événement SearchEvent)
    prisma.candidateDailyStat.aggregate({
      where: { date: { gte: from, lt: to } },
      _sum: { appearances: true },
    }),
    prisma.profileView.count({
      where: { createdAt: { gte: from, lt: to } },
    }),
    prisma.contactRequest.count({
      where: { createdAt: { gte: from, lt: to } },
    }),
    prisma.contactRequest.count({
      where: { status: "ACCEPTED", createdAt: { gte: from, lt: to } },
    }),
    prisma.offer.count({
      where: {
        status: "PUBLISHED",
        publishedAt: { gte: from, lt: to },
      },
    }),
    prisma.offer.findMany({
      where: {
        OR: [
          { publishedAt: { gte: from, lt: to } },
          { status: "PUBLISHED", createdAt: { gte: from, lt: to } },
        ],
      },
      select: { _count: { select: { applications: true } } },
    }),
    prisma.report.count({
      where: { status: { in: ["OPEN", "IN_REVIEW"] } },
    }),
    prisma.$queryRaw<Array<{ date: string; count: bigint }>>`
      SELECT to_char(("createdAt" AT TIME ZONE 'UTC' AT TIME ZONE 'Africa/Douala'), 'YYYY-MM-DD') AS date,
             COUNT(*)::bigint AS count
      FROM "user"
      WHERE role = 'CANDIDATE'
        AND "createdAt" >= ${from}
        AND "createdAt" < ${to}
      GROUP BY 1
      ORDER BY 1
    `,
    prisma.candidateProfile.groupBy({
      by: ["primaryDomainId"],
      _count: { _all: true },
      orderBy: { _count: { primaryDomainId: "desc" } },
      take: 12,
    }),
    prisma.candidateProfile.groupBy({
      by: ["countryId"],
      _count: { _all: true },
      orderBy: { _count: { countryId: "desc" } },
      take: 12,
    }),
    showRevenue
      ? prisma.payment.findMany({
          where: {
            status: "SUCCEEDED",
            paidAt: { gte: from, lt: to },
          },
          select: {
            amount: true,
            offerId: true,
            paidAt: true,
            plan: { select: { code: true, audience: true } },
          },
        })
      : Promise.resolve([]),
  ]);

  const planCounts = new Map<
    string,
    { planCode: string; planNameFr: string; audience: "CANDIDATE" | "RECRUITER"; count: number }
  >();
  for (const sub of activeSubscriptions) {
    if (sub.plan.isDefaultFree) continue;
    const key = sub.plan.code;
    const existing = planCounts.get(key);
    if (existing) {
      existing.count += 1;
    } else {
      planCounts.set(key, {
        planCode: sub.plan.code,
        planNameFr: sub.plan.nameFr,
        audience: sub.plan.audience,
        count: 1,
      });
    }
  }

  const domainIds = domainRows.map((r) => r.primaryDomainId).filter((id): id is string => !!id);
  const countryIds = countryRows.map((r) => r.countryId).filter((id): id is string => !!id);
  const [domains, countries] = await Promise.all([
    domainIds.length
      ? prisma.domain.findMany({
          where: { id: { in: domainIds } },
          select: { id: true, nameFr: true },
        })
      : [],
    countryIds.length
      ? prisma.country.findMany({
          where: { id: { in: countryIds } },
          select: { id: true, nameFr: true },
        })
      : [],
  ]);
  const domainName = new Map(domains.map((d) => [d.id, d.nameFr]));
  const countryName = new Map(countries.map((c) => [c.id, c.nameFr]));

  let revenue: AdminStatsResponse["tiles"]["revenue"] = null;
  let revenueByMonth: AdminStatsResponse["charts"]["revenueByMonth"] = null;

  if (showRevenue) {
    const breakdown = { recruiters: 0, candidates: 0, publications: 0 };
    const byMonth = new Map<
      string,
      { recruiters: number; candidates: number; publications: number }
    >();

    for (const payment of paymentRows) {
      const segment = classifyPaymentRevenue({
        amount: payment.amount,
        offerId: payment.offerId,
        audience: payment.plan.audience,
        planCode: payment.plan.code,
      });
      breakdown[segment] += payment.amount;
      if (payment.paidAt) {
        const month = new Intl.DateTimeFormat("en-CA", {
          timeZone: "Africa/Douala",
          year: "numeric",
          month: "2-digit",
        }).format(payment.paidAt);
        const bucket = byMonth.get(month) ?? {
          recruiters: 0,
          candidates: 0,
          publications: 0,
        };
        bucket[segment] += payment.amount;
        byMonth.set(month, bucket);
      }
    }

    revenue = {
      total: breakdown.recruiters + breakdown.candidates + breakdown.publications,
      currency: "XAF",
      ...breakdown,
    };
    revenueByMonth = [...byMonth.entries()]
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([month, amounts]) => ({ month, ...amounts }));
  }

  const appCounts = applicationAgg.map((o) => o._count.applications);
  const applicationsPerOffer =
    appCounts.length === 0
      ? null
      : Math.round((appCounts.reduce((a, b) => a + b, 0) / appCounts.length) * 10) / 10;

  return {
    period: { preset, from: fromDate, to: toDate },
    tiles: {
      candidateSignups,
      profilesCompleteness80,
      profilesCompleteness100,
      activeProfiles,
      recruiterSignups,
      verifiedOrganizations,
      activeSubscriptionsByPlan: [...planCounts.values()].sort((a, b) => b.count - a.count),
      revenue,
      conversionRecruiterPercent: ratioPercent(paidRecruiterOrgs.length, totalOrganizations),
      conversionCandidatePercent: ratioPercent(paidCandidateUsers.length, totalCandidates),
      searches: searchAppearances._sum.appearances ?? 0,
      profileViews,
      contactsInitiated,
      contactAcceptancePercent: ratioPercent(contactsAccepted, contactsInitiated),
      offersPublished,
      applicationsPerOffer,
      openReports,
    },
    charts: {
      signupsByDay: fillDailySeries(
        fromDate,
        toDate,
        signupRows.map((r) => ({ date: r.date, count: Number(r.count) })),
      ),
      revenueByMonth,
      profilesByDomain: domainRows.map((r) => ({
        id: r.primaryDomainId,
        label: r.primaryDomainId
          ? (domainName.get(r.primaryDomainId) ?? "Domaine inconnu")
          : "Non renseigné",
        count: r._count._all,
      })),
      profilesByCountry: countryRows.map((r) => ({
        id: r.countryId,
        label: r.countryId ? (countryName.get(r.countryId) ?? "Pays inconnu") : "Non renseigné",
        count: r._count._all,
      })),
    },
    canViewRevenue: showRevenue,
  };
}
