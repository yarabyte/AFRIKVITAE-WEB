import type { Prisma } from "@/generated/prisma/client";
import { formatDateDouala, formatXAF } from "@/lib/format";
import {
  BOOLEAN_PLAN_KEYS,
  QUOTA_KEY_LABELS_FR,
  quotaKeysForAudience,
  type AdminPlanUpdateInput,
  type AdminPlanUpsertInput,
  type AdminPromoCreateInput,
} from "@/schemas/admin-plans";
import type { Viewer } from "@/server/auth/viewer";
import { prisma } from "@/server/db";
import { ConflictError, NotFoundError, ValidationError } from "@/server/http/errors";
import { audit } from "@/server/services/audit";
import { assertAdminPlus, assertSuperAdmin } from "@/server/services/admin-guards";

type AuditCtx = { request?: Request; requestId?: string };

function intervalLabelFr(interval: string): string {
  switch (interval) {
    case "MONTH":
      return "Mensuel";
    case "YEAR":
      return "Annuel";
    case "ONE_TIME":
      return "Paiement unique";
    default:
      return "Sans période";
  }
}

export function formatQuotaValueFr(key: string, value: number): string {
  if (BOOLEAN_PLAN_KEYS.has(key)) {
    return value > 0 ? "Inclus" : "Non inclus";
  }
  if (value < 0) return "Illimité";
  return String(value);
}

function normalizeQuotas(
  audience: "CANDIDATE" | "RECRUITER",
  quotas: Array<{ key: string; value: number }>,
): Array<{ key: string; value: number }> {
  const allowed = new Set(quotaKeysForAudience(audience));
  const byKey = new Map(quotas.map((q) => [q.key, q.value]));
  const missing = [...allowed].filter((k) => !byKey.has(k));
  if (missing.length > 0) {
    throw new ValidationError(`Quotas manquants : ${missing.join(", ")}.`);
  }
  for (const q of quotas) {
    if (!allowed.has(q.key)) {
      throw new ValidationError(`Clé de quota invalide pour cette audience : ${q.key}.`);
    }
    if (BOOLEAN_PLAN_KEYS.has(q.key) && q.value !== 0 && q.value !== 1) {
      throw new ValidationError(
        `${QUOTA_KEY_LABELS_FR[q.key] ?? q.key} doit être 0 (non inclus) ou 1 (inclus).`,
      );
    }
  }
  return [...allowed].map((key) => {
    const value = byKey.get(key);
    if (value === undefined) {
      throw new ValidationError(`Quota manquant : ${key}.`);
    }
    return { key, value };
  });
}

function snapshotOf(plan: {
  code: string;
  audience: string;
  nameFr: string;
  nameEn: string;
  descriptionFr: string;
  priceAmount: number;
  currency: string;
  interval: string;
  isActive: boolean;
  sortOrder: number;
  isDefaultFree: boolean;
  quotas: Array<{ key: string; value: number }>;
}) {
  return {
    code: plan.code,
    audience: plan.audience,
    nameFr: plan.nameFr,
    nameEn: plan.nameEn,
    descriptionFr: plan.descriptionFr,
    priceAmount: plan.priceAmount,
    currency: plan.currency,
    interval: plan.interval,
    isActive: plan.isActive,
    sortOrder: plan.sortOrder,
    isDefaultFree: plan.isDefaultFree,
    quotas: plan.quotas.map((q) => ({ key: q.key, value: q.value })),
  };
}

async function clearOtherDefaultFree(
  tx: Prisma.TransactionClient,
  audience: "CANDIDATE" | "RECRUITER",
  exceptPlanId: string,
) {
  await tx.plan.updateMany({
    where: { audience, isDefaultFree: true, id: { not: exceptPlanId } },
    data: { isDefaultFree: false },
  });
}

export async function listAdminPlans(viewer: Viewer) {
  assertAdminPlus(viewer);

  const [plans, promos] = await Promise.all([
    prisma.plan.findMany({
      include: {
        quotas: { orderBy: { key: "asc" } },
        _count: { select: { subscriptions: true, revisions: true } },
      },
      orderBy: [{ audience: "asc" }, { sortOrder: "asc" }, { priceAmount: "asc" }],
    }),
    prisma.promoCode.findMany({
      include: { plan: { select: { id: true, code: true, nameFr: true } } },
      orderBy: { createdAt: "desc" },
      take: 50,
    }),
  ]);

  return {
    canEdit: viewer.role === "SUPER_ADMIN",
    items: plans.map((p) => ({
      id: p.id,
      code: p.code,
      audience: p.audience,
      nameFr: p.nameFr,
      nameEn: p.nameEn,
      descriptionFr: p.descriptionFr,
      priceAmount: p.priceAmount,
      priceFormatted: formatXAF(p.priceAmount),
      interval: p.interval,
      intervalLabelFr: intervalLabelFr(p.interval),
      isActive: p.isActive,
      sortOrder: p.sortOrder,
      isDefaultFree: p.isDefaultFree,
      activeSubscriptions: p._count.subscriptions,
      revisionCount: p._count.revisions,
      quotas: p.quotas.map((q) => ({
        key: q.key,
        value: q.value,
        labelFr: QUOTA_KEY_LABELS_FR[q.key] ?? q.key,
        displayFr: formatQuotaValueFr(q.key, q.value),
      })),
    })),
    promos: promos.map((p) => ({
      id: p.id,
      code: p.code,
      discountType: p.discountType,
      discountValue: p.discountValue,
      discountLabelFr:
        p.discountType === "PERCENT" ? `${p.discountValue} %` : formatXAF(p.discountValue),
      planId: p.planId,
      planCode: p.plan?.code ?? null,
      planNameFr: p.plan?.nameFr ?? null,
      startsAt: p.startsAt.toISOString(),
      endsAt: p.endsAt.toISOString(),
      startsAtLabelFr: formatDateDouala(p.startsAt),
      endsAtLabelFr: formatDateDouala(p.endsAt),
      maxRedemptions: p.maxRedemptions,
      redemptionCount: p.redemptionCount,
      isActive: p.isActive,
    })),
  };
}

export async function getAdminPlan(viewer: Viewer, planId: string) {
  assertAdminPlus(viewer);

  const plan = await prisma.plan.findUnique({
    where: { id: planId },
    include: {
      quotas: true,
      revisions: {
        orderBy: { createdAt: "desc" },
        take: 20,
        include: { changedBy: { select: { id: true, name: true, email: true } } },
      },
    },
  });
  if (!plan) throw new NotFoundError("Plan introuvable.");

  const expectedKeys = quotaKeysForAudience(plan.audience);
  const byKey = new Map(plan.quotas.map((q) => [q.key, q.value]));

  return {
    canEdit: viewer.role === "SUPER_ADMIN",
    plan: {
      id: plan.id,
      code: plan.code,
      audience: plan.audience,
      nameFr: plan.nameFr,
      nameEn: plan.nameEn,
      descriptionFr: plan.descriptionFr,
      priceAmount: plan.priceAmount,
      priceFormatted: formatXAF(plan.priceAmount),
      interval: plan.interval,
      intervalLabelFr: intervalLabelFr(plan.interval),
      isActive: plan.isActive,
      sortOrder: plan.sortOrder,
      isDefaultFree: plan.isDefaultFree,
      quotas: expectedKeys.map((key) => ({
        key,
        value: byKey.get(key) ?? (BOOLEAN_PLAN_KEYS.has(key) ? 0 : 0),
        labelFr: QUOTA_KEY_LABELS_FR[key] ?? key,
        isBoolean: BOOLEAN_PLAN_KEYS.has(key),
      })),
    },
    revisions: plan.revisions.map((r) => ({
      id: r.id,
      createdAt: r.createdAt.toISOString(),
      createdAtLabelFr: formatDateDouala(r.createdAt, {
        day: "numeric",
        month: "short",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      }),
      note: r.note,
      changedByName: r.changedBy?.name ?? "Système",
      snapshot: r.snapshot,
    })),
  };
}

export async function updateAdminPlan(
  viewer: Viewer,
  input: AdminPlanUpdateInput,
  ctx: AuditCtx = {},
) {
  assertSuperAdmin(viewer);

  const existing = await prisma.plan.findUnique({
    where: { id: input.id },
    include: { quotas: true },
  });
  if (!existing) throw new NotFoundError("Plan introuvable.");

  const normalizedQuotas = normalizeQuotas(existing.audience, input.quotas);

  const updated = await prisma.$transaction(async (tx) => {
    if (input.isDefaultFree) {
      await clearOtherDefaultFree(tx, existing.audience, existing.id);
    }

    await tx.planRevision.create({
      data: {
        planId: existing.id,
        changedById: viewer.user.id,
        note: input.note ?? "Mise à jour du plan",
        snapshot: snapshotOf({
          ...existing,
          quotas: existing.quotas,
        }) as Prisma.InputJsonValue,
      },
    });

    const plan = await tx.plan.update({
      where: { id: existing.id },
      data: {
        nameFr: input.nameFr,
        nameEn: input.nameEn,
        descriptionFr: input.descriptionFr,
        priceAmount: input.priceAmount,
        interval: input.interval,
        isActive: input.isActive,
        sortOrder: input.sortOrder,
        isDefaultFree: input.isDefaultFree,
      },
    });

    for (const q of normalizedQuotas) {
      await tx.planQuota.upsert({
        where: { planId_key: { planId: plan.id, key: q.key } },
        create: { planId: plan.id, key: q.key, value: q.value },
        update: { value: q.value },
      });
    }

    // Retirer les clés obsolètes hors catalogue
    await tx.planQuota.deleteMany({
      where: {
        planId: plan.id,
        key: { notIn: normalizedQuotas.map((q) => q.key) },
      },
    });

    return plan;
  });

  await audit(
    { viewer, request: ctx.request, requestId: ctx.requestId },
    "PLAN_UPDATED",
    { type: "Plan", id: updated.id },
    {
      code: updated.code,
      priceAmount: updated.priceAmount,
      previousPriceAmount: existing.priceAmount,
    },
  );

  return { id: updated.id, code: updated.code };
}

export async function createAdminPlan(
  viewer: Viewer,
  input: AdminPlanUpsertInput,
  ctx: AuditCtx = {},
) {
  assertSuperAdmin(viewer);
  const quotas = normalizeQuotas(input.audience, input.quotas);

  const duplicate = await prisma.plan.findUnique({ where: { code: input.code } });
  if (duplicate) {
    throw new ConflictError("Un plan avec ce code existe déjà.");
  }

  const created = await prisma.$transaction(async (tx) => {
    const plan = await tx.plan.create({
      data: {
        code: input.code,
        audience: input.audience,
        nameFr: input.nameFr,
        nameEn: input.nameEn,
        descriptionFr: input.descriptionFr,
        priceAmount: input.priceAmount,
        interval: input.interval,
        isActive: input.isActive,
        sortOrder: input.sortOrder,
        isDefaultFree: input.isDefaultFree,
        quotas: {
          create: quotas.map((q) => ({ key: q.key, value: q.value })),
        },
      },
      include: { quotas: true },
    });

    if (input.isDefaultFree) {
      await clearOtherDefaultFree(tx, input.audience, plan.id);
    }

    await tx.planRevision.create({
      data: {
        planId: plan.id,
        changedById: viewer.user.id,
        note: input.note ?? "Création du plan",
        snapshot: snapshotOf(plan) as Prisma.InputJsonValue,
      },
    });

    return plan;
  });

  await audit(
    { viewer, request: ctx.request, requestId: ctx.requestId },
    "PLAN_CREATED",
    { type: "Plan", id: created.id },
    { code: created.code, priceAmount: created.priceAmount },
  );

  return { id: created.id, code: created.code };
}

export async function createAdminPromo(
  viewer: Viewer,
  input: AdminPromoCreateInput,
  ctx: AuditCtx = {},
) {
  assertSuperAdmin(viewer);

  if (input.planId) {
    const plan = await prisma.plan.findUnique({ where: { id: input.planId } });
    if (!plan) throw new NotFoundError("Plan associé introuvable.");
  }

  try {
    const promo = await prisma.promoCode.create({
      data: {
        code: input.code,
        discountType: input.discountType,
        discountValue: input.discountValue,
        planId: input.planId ?? null,
        startsAt: new Date(input.startsAt),
        endsAt: new Date(input.endsAt),
        maxRedemptions: input.maxRedemptions ?? null,
        isActive: input.isActive,
      },
    });

    await audit(
      { viewer, request: ctx.request, requestId: ctx.requestId },
      "PROMO_CREATED",
      { type: "PromoCode", id: promo.id },
      { code: promo.code, discountType: promo.discountType, discountValue: promo.discountValue },
    );

    return { id: promo.id, code: promo.code };
  } catch (error) {
    if (
      typeof error === "object" &&
      error &&
      "code" in error &&
      (error as { code?: string }).code === "P2002"
    ) {
      throw new ConflictError("Ce code promo existe déjà.");
    }
    throw error;
  }
}

export async function setAdminPromoActive(
  viewer: Viewer,
  promoId: string,
  isActive: boolean,
  ctx: AuditCtx = {},
) {
  assertSuperAdmin(viewer);
  const promo = await prisma.promoCode.findUnique({ where: { id: promoId } });
  if (!promo) throw new NotFoundError("Code promo introuvable.");

  await prisma.promoCode.update({
    where: { id: promoId },
    data: { isActive },
  });

  await audit(
    { viewer, request: ctx.request, requestId: ctx.requestId },
    isActive ? "PROMO_ACTIVATED" : "PROMO_DEACTIVATED",
    { type: "PromoCode", id: promoId },
    { code: promo.code },
  );

  return { id: promoId, isActive };
}

/**
 * Résout un code promo actif pour un plan donné.
 * Retourne le montant final (multiple de 5) et l'id promo à incrémenter après succès.
 */
export async function applyPromoToAmount(input: {
  planId: string;
  amount: number;
  promoCode?: string | null;
}): Promise<{ amount: number; promoId: string | null; discountAmount: number }> {
  const code = input.promoCode?.trim().toUpperCase();
  if (!code) {
    return { amount: input.amount, promoId: null, discountAmount: 0 };
  }

  const now = new Date();
  const promo = await prisma.promoCode.findFirst({
    where: {
      code,
      isActive: true,
      startsAt: { lte: now },
      endsAt: { gt: now },
      OR: [{ planId: null }, { planId: input.planId }],
    },
  });

  if (!promo) {
    throw new ValidationError("Code promo invalide ou expiré.");
  }
  if (promo.maxRedemptions !== null && promo.redemptionCount >= promo.maxRedemptions) {
    throw new ValidationError("Ce code promo a atteint sa limite d'utilisations.");
  }

  let discount = 0;
  if (promo.discountType === "PERCENT") {
    discount = Math.floor((input.amount * promo.discountValue) / 100);
  } else {
    discount = promo.discountValue;
  }
  discount = Math.min(discount, input.amount);
  // Arrondi bas au multiple de 5 pour le montant final
  let finalAmount = input.amount - discount;
  finalAmount = Math.max(0, Math.floor(finalAmount / 5) * 5);
  discount = input.amount - finalAmount;

  return { amount: finalAmount, promoId: promo.id, discountAmount: discount };
}

export async function incrementPromoRedemption(promoId: string): Promise<void> {
  await prisma.promoCode.update({
    where: { id: promoId },
    data: { redemptionCount: { increment: 1 } },
  });
}
