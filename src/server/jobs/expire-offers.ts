/**
 * Expiration des offres (logique W06 ; déclenchement cron W08).
 */

import { deepLinkOffers } from "@/lib/deep-link";
import { prisma } from "@/server/db";
import { notify } from "@/server/notifications/dispatch";
import { getAppSetting } from "@/server/services/settings";
import { logger } from "@/server/logger";

export async function warnExpiringOffers(now = new Date()): Promise<number> {
  const warningDays = await getAppSetting<number>("offers.expireWarningDays", 3);
  const from = new Date(now);
  from.setUTCDate(from.getUTCDate() + warningDays);
  const dayStart = new Date(Date.UTC(from.getUTCFullYear(), from.getUTCMonth(), from.getUTCDate()));
  const dayEnd = new Date(dayStart);
  dayEnd.setUTCDate(dayEnd.getUTCDate() + 1);

  const offers = await prisma.offer.findMany({
    where: {
      status: "PUBLISHED",
      expiresAt: { gte: dayStart, lt: dayEnd },
    },
    include: {
      organization: {
        include: {
          members: {
            where: { role: "OWNER" },
            take: 1,
            select: { userId: true },
          },
        },
      },
    },
  });

  let n = 0;
  for (const offer of offers) {
    const ownerId = offer.organization.members[0]?.userId;
    if (!ownerId) continue;
    await notify(ownerId, "COMPATIBLE_OFFER", {
      title: "Offre bientôt expirée",
      body: `« ${offer.title} » expire dans ${warningDays} jours.`,
      data: {
        deepLink: deepLinkOffers(offer.id),
        offerId: offer.id,
        kind: "OFFER_EXPIRING",
      },
    });
    n += 1;
  }
  return n;
}

export async function expireOffers(now = new Date()): Promise<number> {
  const result = await prisma.offer.updateMany({
    where: {
      status: { in: ["PUBLISHED", "SUSPENDED"] },
      expiresAt: { lte: now },
    },
    data: { status: "EXPIRED" },
  });

  if (result.count > 0) {
    logger.info({ count: result.count }, "offers expired");
  }
  return result.count;
}

/** Point d'entrée job (W08 cron). */
export async function runExpireOffersJob(): Promise<{ warned: number; expired: number }> {
  const warned = await warnExpiringOffers();
  const expired = await expireOffers();
  return { warned, expired };
}
