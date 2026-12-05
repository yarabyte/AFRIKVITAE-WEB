import { deepLinkNotifications } from "@/lib/deep-link";
import { prisma } from "@/server/db";
import { notify } from "@/server/notifications/dispatch";
import { getAppSetting } from "@/server/services/settings";

/** Profils incomplets à J+3 et J+10. */
export async function sendProfileReminders(now = new Date()): Promise<{ sent: number }> {
  const minCompleteness = await getAppSetting<number>("moderation.candidateMinCompleteness", 60);
  let sent = 0;

  for (const days of [3, 10] as const) {
    const from = new Date(now);
    from.setUTCDate(from.getUTCDate() - days);
    const dayStart = new Date(
      Date.UTC(from.getUTCFullYear(), from.getUTCMonth(), from.getUTCDate()),
    );
    const dayEnd = new Date(dayStart);
    dayEnd.setUTCDate(dayEnd.getUTCDate() + 1);

    const profiles = await prisma.candidateProfile.findMany({
      where: {
        createdAt: { gte: dayStart, lt: dayEnd },
        completeness: { lt: minCompleteness },
        user: { status: "ACTIVE" },
      },
      select: { id: true, userId: true, completeness: true },
      take: 100,
    });

    for (const p of profiles) {
      const already = await prisma.notification.findFirst({
        where: {
          userId: p.userId,
          type: "PROFILE_INCOMPLETE",
          createdAt: { gte: dayStart },
        },
      });
      if (already) continue;

      await notify(p.userId, "PROFILE_INCOMPLETE", {
        title: "Compléter mon profil",
        body: `Votre profil est complété à ${p.completeness} %. Quelques informations supplémentaires augmenteront votre visibilité.`,
        data: {
          deepLink: deepLinkNotifications(),
          day: days,
          completeness: p.completeness,
        },
      });
      sent += 1;
    }
  }

  return { sent };
}
