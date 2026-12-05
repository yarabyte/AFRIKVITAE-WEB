import { deepLinkBilling } from "@/lib/deep-link";
import { formatDateDouala } from "@/lib/format";
import { prisma } from "@/server/db";
import { notify } from "@/server/notifications/dispatch";
import { getAppSetting } from "@/server/services/settings";

/**
 * Rappels J-3, expiration après grâce, retour au plan gratuit.
 */
export async function processSubscriptions(now = new Date()): Promise<{
  reminded: number;
  expired: number;
}> {
  const graceDays = await getAppSetting<number>("billing.graceDays", 3);
  let reminded = 0;
  let expired = 0;

  const inThreeDays = new Date(now);
  inThreeDays.setUTCDate(inThreeDays.getUTCDate() + 3);
  const dayStart = new Date(
    Date.UTC(inThreeDays.getUTCFullYear(), inThreeDays.getUTCMonth(), inThreeDays.getUTCDate()),
  );
  const dayEnd = new Date(dayStart);
  dayEnd.setUTCDate(dayEnd.getUTCDate() + 1);

  const expiring = await prisma.subscription.findMany({
    where: {
      status: "ACTIVE",
      cancelAtPeriodEnd: false,
      currentPeriodEnd: { gte: dayStart, lt: dayEnd },
      plan: { isDefaultFree: false },
    },
    include: {
      plan: true,
      organization: { include: { members: { where: { role: "OWNER" }, take: 1 } } },
      candidateUser: true,
    },
  });

  for (const sub of expiring) {
    const userId = sub.candidateUserId ?? sub.organization?.members[0]?.userId;
    if (!userId) continue;

    const already = await prisma.notification.findFirst({
      where: {
        userId,
        type: "SUBSCRIPTION_EXPIRING",
        createdAt: { gte: dayStart },
        data: { path: ["subscriptionId"], equals: sub.id },
      },
    });
    if (already) continue;

    await notify(userId, "SUBSCRIPTION_EXPIRING", {
      title: "Abonnement bientôt expiré",
      body: `Votre formule ${sub.plan.nameFr} expire le ${formatDateDouala(sub.currentPeriodEnd)}. Renouvelez pour conserver vos avantages.`,
      data: {
        deepLink: deepLinkBilling(),
        subscriptionId: sub.id,
        planCode: sub.plan.code,
      },
    });
    reminded += 1;
  }

  const graceCutoff = new Date(now);
  graceCutoff.setUTCDate(graceCutoff.getUTCDate() - graceDays);

  const toExpire = await prisma.subscription.findMany({
    where: {
      status: "ACTIVE",
      currentPeriodEnd: { lt: graceCutoff },
      plan: { isDefaultFree: false },
    },
    include: {
      plan: true,
      organization: { include: { members: { where: { role: "OWNER" }, take: 1 } } },
    },
  });

  for (const sub of toExpire) {
    await prisma.$transaction(async (tx) => {
      await tx.subscription.update({
        where: { id: sub.id },
        data: { status: "EXPIRED" },
      });

      const freeCode = sub.organizationId ? "RECRUITER_DISCOVERY" : "CANDIDATE_FREE";
      const freePlan = await tx.plan.findUniqueOrThrow({ where: { code: freeCode } });
      const far = new Date(now);
      far.setUTCFullYear(far.getUTCFullYear() + 100);

      await tx.subscription.create({
        data: {
          organizationId: sub.organizationId,
          candidateUserId: sub.candidateUserId,
          planId: freePlan.id,
          status: "ACTIVE",
          currentPeriodStart: now,
          currentPeriodEnd: far,
        },
      });
    });

    const userId = sub.candidateUserId ?? sub.organization?.members[0]?.userId;
    if (userId) {
      await notify(userId, "SUBSCRIPTION_EXPIRED", {
        title: "Abonnement expiré",
        body: `Votre formule ${sub.plan.nameFr} a expiré. Vous êtes repassé sur la formule gratuite.`,
        data: {
          deepLink: deepLinkBilling(),
          subscriptionId: sub.id,
          planCode: sub.plan.code,
        },
      });
    }
    expired += 1;
  }

  // cancelAtPeriodEnd déjà échu (sans grâce payante) → EXPIRED + free
  const canceledEnded = await prisma.subscription.findMany({
    where: {
      status: "ACTIVE",
      cancelAtPeriodEnd: true,
      currentPeriodEnd: { lt: now },
      plan: { isDefaultFree: false },
    },
    include: {
      plan: true,
      organization: { include: { members: { where: { role: "OWNER" }, take: 1 } } },
    },
  });

  for (const sub of canceledEnded) {
    await prisma.$transaction(async (tx) => {
      await tx.subscription.update({
        where: { id: sub.id },
        data: { status: "CANCELED" },
      });
      const freeCode = sub.organizationId ? "RECRUITER_DISCOVERY" : "CANDIDATE_FREE";
      const freePlan = await tx.plan.findUniqueOrThrow({ where: { code: freeCode } });
      const far = new Date(now);
      far.setUTCFullYear(far.getUTCFullYear() + 100);
      const existingFree = await tx.subscription.findFirst({
        where: {
          status: "ACTIVE",
          planId: freePlan.id,
          ...(sub.organizationId
            ? { organizationId: sub.organizationId }
            : sub.candidateUserId
              ? { candidateUserId: sub.candidateUserId }
              : { id: "impossible" }),
        },
      });
      if (!existingFree) {
        await tx.subscription.create({
          data: {
            organizationId: sub.organizationId,
            candidateUserId: sub.candidateUserId,
            planId: freePlan.id,
            status: "ACTIVE",
            currentPeriodStart: now,
            currentPeriodEnd: far,
          },
        });
      }
    });
    expired += 1;
  }

  return { reminded, expired };
}
