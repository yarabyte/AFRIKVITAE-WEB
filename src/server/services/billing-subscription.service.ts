import { formatDateDouala, formatXAF } from "@/lib/format";
import { DISCLAIMER_FR } from "@/schemas/billing";
import type { Viewer } from "@/server/auth/viewer";
import { prisma } from "@/server/db";
import { ConflictError, NotFoundError } from "@/server/http/errors";
import { requireOrganizationId } from "@/server/services/recruiter-helpers";
import { audit } from "@/server/services/audit";

export async function getCurrentSubscription(viewer: Viewer) {
  let sub = null;
  if (viewer.role === "RECRUITER") {
    const organizationId = requireOrganizationId(viewer);
    sub = await prisma.subscription.findFirst({
      where: {
        organizationId,
        status: { in: ["ACTIVE", "PENDING_PAYMENT", "SUSPENDED"] },
      },
      include: { plan: true },
      orderBy: { createdAt: "desc" },
    });
    if (!sub) {
      sub = await prisma.subscription.findFirst({
        where: { organizationId },
        include: { plan: true },
        orderBy: { createdAt: "desc" },
      });
    }
  } else if (viewer.role === "CANDIDATE") {
    sub = await prisma.subscription.findFirst({
      where: {
        candidateUserId: viewer.user.id,
        status: { in: ["ACTIVE", "PENDING_PAYMENT", "SUSPENDED"] },
      },
      include: { plan: true },
      orderBy: { createdAt: "desc" },
    });
    if (!sub) {
      sub = await prisma.subscription.findFirst({
        where: { candidateUserId: viewer.user.id },
        include: { plan: true },
        orderBy: { createdAt: "desc" },
      });
    }
  }

  if (!sub) {
    const freeCode = viewer.role === "RECRUITER" ? "RECRUITER_DISCOVERY" : "CANDIDATE_FREE";
    const free = await prisma.plan.findUniqueOrThrow({ where: { code: freeCode } });
    return {
      id: null,
      planCode: free.code,
      planNameFr: free.nameFr,
      priceAmount: free.priceAmount,
      priceFormatted: formatXAF(free.priceAmount),
      interval: free.interval,
      status: "ACTIVE" as const,
      currentPeriodEnd: null,
      renewalLabelFr: null,
      cancelAtPeriodEnd: false,
      disclaimerFr: DISCLAIMER_FR,
    };
  }

  const renewalLabelFr =
    sub.status === "ACTIVE" && !sub.cancelAtPeriodEnd
      ? `Renouvellement le ${formatDateDouala(sub.currentPeriodEnd, {
          day: "numeric",
          month: "short",
        })}`
      : sub.cancelAtPeriodEnd
        ? `Prend fin le ${formatDateDouala(sub.currentPeriodEnd, {
            day: "numeric",
            month: "short",
          })}`
        : null;

  return {
    id: sub.id,
    planCode: sub.plan.code,
    planNameFr: sub.plan.nameFr,
    priceAmount: sub.plan.priceAmount,
    priceFormatted: formatXAF(sub.plan.priceAmount),
    interval: sub.plan.interval,
    status: sub.status,
    currentPeriodEnd: sub.currentPeriodEnd.toISOString(),
    renewalLabelFr,
    cancelAtPeriodEnd: sub.cancelAtPeriodEnd,
    disclaimerFr: DISCLAIMER_FR,
  };
}

export async function cancelSubscription(viewer: Viewer, request?: Request) {
  let sub = null;
  if (viewer.role === "RECRUITER") {
    const organizationId = requireOrganizationId(viewer);
    sub = await prisma.subscription.findFirst({
      where: { organizationId, status: "ACTIVE" },
      orderBy: { createdAt: "desc" },
    });
  } else {
    sub = await prisma.subscription.findFirst({
      where: { candidateUserId: viewer.user.id, status: "ACTIVE" },
      orderBy: { createdAt: "desc" },
    });
  }
  if (!sub) throw new NotFoundError("Aucun abonnement actif.");
  if (sub.cancelAtPeriodEnd) {
    throw new ConflictError("La résiliation à l'échéance est déjà planifiée.");
  }

  const updated = await prisma.subscription.update({
    where: { id: sub.id },
    data: { cancelAtPeriodEnd: true },
  });

  await audit(
    { viewer, request },
    "SUBSCRIPTION_CANCEL_AT_PERIOD_END",
    { type: "Subscription", id: sub.id },
    {},
  );

  return {
    id: updated.id,
    cancelAtPeriodEnd: true as const,
    currentPeriodEnd: updated.currentPeriodEnd.toISOString(),
  };
}
