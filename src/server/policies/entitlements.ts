/**
 * Entitlements freemium — docs/regles-metier.md §3.
 * Quotas / features lus depuis Plan + PlanQuota (jamais en dur).
 */

import type { Prisma, UsageSubjectType } from "@/generated/prisma/client";
import { currentPeriodKey } from "@/lib/period";
import type { Viewer } from "@/server/auth/viewer";
import { prisma } from "@/server/db";
import { QuotaExceededError } from "@/server/http/errors";
import type { Entitlements, QuotaUsage } from "@/server/policies/entitlements-types";

export type { Entitlements, QuotaUsage } from "@/server/policies/entitlements-types";
export { hasFeature, requireFeature, searchResultsMax } from "@/server/policies/entitlements-types";

/** Clés booléennes (0 = off, >0 = on). */
export const FEATURE_KEYS = [
  "ADVANCED_FILTERS",
  "CV_DOWNLOAD",
  "MESSAGING",
  "PRIORITY_SUPPORT",
  "APPLY_TO_OFFERS",
  "VISIBILITY_STATS",
  "INSTANT_ALERTS",
  "PROFILE_DIAGNOSIS",
  "EARLY_ACCESS_OFFERS",
  "SAVED_SEARCH_ALERTS",
] as const;

export type FeatureKey = (typeof FEATURE_KEYS)[number];

/** Quotas numériques (−1 = illimité). */
export const QUOTA_KEYS = [
  "PROFILE_VIEWS_PER_MONTH",
  "SEARCH_RESULTS_MAX",
  "CONTACT_REQUESTS_PER_MONTH",
  "FAVORITES_MAX",
  "SAVED_SEARCH_ALERTS",
  "JOB_POSTS_ACTIVE_MAX",
  "TEAM_MEMBERS_MAX",
] as const;

export type QuotaKey = (typeof QUOTA_KEYS)[number];

export type QuotaSubject = {
  subjectType: UsageSubjectType;
  subjectId: string;
};

type TxClient = Prisma.TransactionClient;

const FEATURE_KEY_SET = new Set<string>(FEATURE_KEYS);
const QUOTA_KEY_SET = new Set<string>(QUOTA_KEYS);

function remainingOf(limit: number, used: number): number | null {
  if (limit < 0) return null;
  return Math.max(0, limit - used);
}

async function loadPlanQuotas(
  planCode: string,
): Promise<{ planCode: string; planName: string; quotas: Map<string, number> }> {
  const plan = await prisma.plan.findUnique({
    where: { code: planCode },
    include: { quotas: true },
  });
  if (!plan) {
    return { planCode, planName: planCode, quotas: new Map() };
  }
  const quotas = new Map<string, number>();
  for (const q of plan.quotas) {
    quotas.set(q.key, q.value);
  }
  return { planCode: plan.code, planName: plan.nameFr, quotas };
}

async function resolveActiveSubscription(viewer: Viewer) {
  if (viewer.organizationId) {
    return prisma.subscription.findFirst({
      where: { organizationId: viewer.organizationId, status: "ACTIVE" },
      include: { plan: { include: { quotas: true } } },
      orderBy: { createdAt: "desc" },
    });
  }
  if (viewer.role === "CANDIDATE") {
    return prisma.subscription.findFirst({
      where: { candidateUserId: viewer.user.id, status: "ACTIVE" },
      include: { plan: { include: { quotas: true } } },
      orderBy: { createdAt: "desc" },
    });
  }
  return null;
}

function defaultPlanCode(viewer: Viewer): string {
  if (viewer.organizationId || viewer.role === "RECRUITER") {
    return "RECRUITER_DISCOVERY";
  }
  return "CANDIDATE_FREE";
}

export function entitlementsSubject(viewer: Viewer): QuotaSubject | null {
  if (viewer.organizationId) {
    return { subjectType: "ORGANIZATION", subjectId: viewer.organizationId };
  }
  if (viewer.role === "CANDIDATE") {
    return { subjectType: "USER", subjectId: viewer.user.id };
  }
  return null;
}

async function countUsed(
  subject: QuotaSubject,
  quotaKey: string,
  periodKey: string,
  organizationId?: string,
): Promise<number> {
  switch (quotaKey) {
    case "PROFILE_VIEWS_PER_MONTH":
    case "CONTACT_REQUESTS_PER_MONTH": {
      const row = await prisma.usageCounter.findUnique({
        where: {
          subjectType_subjectId_quotaKey_periodKey: {
            subjectType: subject.subjectType,
            subjectId: subject.subjectId,
            quotaKey,
            periodKey,
          },
        },
      });
      return row?.count ?? 0;
    }
    case "FAVORITES_MAX": {
      if (subject.subjectType !== "ORGANIZATION") return 0;
      return prisma.favorite.count({ where: { organizationId: subject.subjectId } });
    }
    case "SAVED_SEARCH_ALERTS": {
      if (subject.subjectType !== "ORGANIZATION") return 0;
      return prisma.savedSearch.count({ where: { organizationId: subject.subjectId } });
    }
    case "TEAM_MEMBERS_MAX": {
      if (subject.subjectType !== "ORGANIZATION") return 0;
      return prisma.organizationMember.count({ where: { organizationId: subject.subjectId } });
    }
    case "JOB_POSTS_ACTIVE_MAX": {
      const orgId = organizationId ?? subject.subjectId;
      if (subject.subjectType !== "ORGANIZATION") return 0;
      return prisma.offer.count({
        where: { organizationId: orgId, status: { in: ["PUBLISHED", "PENDING_REVIEW"] } },
      });
    }
    case "SEARCH_RESULTS_MAX":
      return 0;
    default: {
      const row = await prisma.usageCounter.findUnique({
        where: {
          subjectType_subjectId_quotaKey_periodKey: {
            subjectType: subject.subjectType,
            subjectId: subject.subjectId,
            quotaKey,
            periodKey,
          },
        },
      });
      return row?.count ?? 0;
    }
  }
}

export async function getEntitlements(viewer: Viewer): Promise<Entitlements> {
  const subscription = await resolveActiveSubscription(viewer);
  const periodKey = currentPeriodKey();

  let planCode: string;
  let planName: string;
  let status: string;
  let periodEnd: string | null;
  let quotaMap: Map<string, number>;

  if (subscription) {
    planCode = subscription.plan.code;
    planName = subscription.plan.nameFr;
    status = subscription.status;
    periodEnd = subscription.currentPeriodEnd?.toISOString() ?? null;
    quotaMap = new Map(subscription.plan.quotas.map((q) => [q.key, q.value]));
  } else {
    const fallback = await loadPlanQuotas(defaultPlanCode(viewer));
    planCode = fallback.planCode;
    planName = fallback.planName;
    status = "ACTIVE";
    periodEnd = null;
    quotaMap = fallback.quotas;
  }

  const subject = entitlementsSubject(viewer);
  const features: Record<string, boolean> = {};
  const quotas: Record<string, QuotaUsage> = {};

  for (const [key, value] of quotaMap) {
    if (FEATURE_KEY_SET.has(key)) {
      features[key] = value > 0;
    }
    if (QUOTA_KEY_SET.has(key) || !FEATURE_KEY_SET.has(key)) {
      const used = subject ? await countUsed(subject, key, periodKey, viewer.organizationId) : 0;
      quotas[key] = {
        limit: value,
        used,
        remaining: remainingOf(value, used),
      };
    }
  }

  // Garantir les clés feature connues même absentes du plan
  for (const key of FEATURE_KEYS) {
    if (!(key in features)) {
      features[key] = false;
    }
  }

  return { planCode, planName, status, periodEnd, features, quotas };
}

/**
 * Consomme 1 unité de quota de façon atomique (UsageCounter + FOR UPDATE).
 * Lève `QUOTA_EXCEEDED` si la limite est atteinte.
 */
export async function consumeQuota(
  subject: QuotaSubject,
  quotaKey: string,
  options?: { periodKey?: string; tx?: TxClient },
): Promise<{ limit: number; used: number }> {
  const periodKey = options?.periodKey ?? currentPeriodKey();
  const run = async (tx: TxClient) => {
    const planQuota = await resolveQuotaLimit(subject, quotaKey, tx);
    const limit = planQuota;

    await tx.$executeRaw`
      INSERT INTO "UsageCounter" ("id", "subjectType", "subjectId", "quotaKey", "periodKey", "count", "createdAt", "updatedAt")
      VALUES (${crypto.randomUUID()}, ${subject.subjectType}::"UsageSubjectType", ${subject.subjectId}, ${quotaKey}, ${periodKey}, 0, NOW(), NOW())
      ON CONFLICT ("subjectType", "subjectId", "quotaKey", "periodKey") DO NOTHING
    `;

    const rows = await tx.$queryRaw<Array<{ count: number }>>`
      SELECT "count" FROM "UsageCounter"
      WHERE "subjectType" = ${subject.subjectType}::"UsageSubjectType"
        AND "subjectId" = ${subject.subjectId}
        AND "quotaKey" = ${quotaKey}
        AND "periodKey" = ${periodKey}
      FOR UPDATE
    `;
    const used = rows[0]?.count ?? 0;

    if (limit >= 0 && used >= limit) {
      throw new QuotaExceededError(undefined, { quotaKey, limit, used });
    }

    await tx.$executeRaw`
      UPDATE "UsageCounter"
      SET "count" = "count" + 1, "updatedAt" = NOW()
      WHERE "subjectType" = ${subject.subjectType}::"UsageSubjectType"
        AND "subjectId" = ${subject.subjectId}
        AND "quotaKey" = ${quotaKey}
        AND "periodKey" = ${periodKey}
    `;

    return { limit, used: used + 1 };
  };

  if (options?.tx) {
    return run(options.tx);
  }
  return prisma.$transaction((tx) => run(tx));
}

async function resolveQuotaLimit(
  subject: QuotaSubject,
  quotaKey: string,
  tx: TxClient,
): Promise<number> {
  if (subject.subjectType === "ORGANIZATION") {
    const sub = await tx.subscription.findFirst({
      where: { organizationId: subject.subjectId, status: "ACTIVE" },
      include: { plan: { include: { quotas: true } } },
      orderBy: { createdAt: "desc" },
    });
    if (sub) {
      return sub.plan.quotas.find((q) => q.key === quotaKey)?.value ?? 0;
    }
    const plan = await tx.plan.findUnique({
      where: { code: "RECRUITER_DISCOVERY" },
      include: { quotas: true },
    });
    return plan?.quotas.find((q) => q.key === quotaKey)?.value ?? 0;
  }

  const sub = await tx.subscription.findFirst({
    where: { candidateUserId: subject.subjectId, status: "ACTIVE" },
    include: { plan: { include: { quotas: true } } },
    orderBy: { createdAt: "desc" },
  });
  if (sub) {
    return sub.plan.quotas.find((q) => q.key === quotaKey)?.value ?? 0;
  }
  const plan = await tx.plan.findUnique({
    where: { code: "CANDIDATE_FREE" },
    include: { quotas: true },
  });
  return plan?.quotas.find((q) => q.key === quotaKey)?.value ?? 0;
}
