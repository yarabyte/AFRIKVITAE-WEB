import { deepLinkTalents } from "@/lib/deep-link";
import { talentSearchQuerySchema } from "@/schemas/recruiter";
import type { Viewer } from "@/server/auth/viewer";
import { prisma } from "@/server/db";
import { notify } from "@/server/notifications/dispatch";
import { searchRecruiterTalents } from "@/server/services/talent-search.service";

/**
 * Exécute les recherches sauvegardées Pro (alertEnabled) et notifie.
 */
export async function runSavedSearchAlerts(now = new Date()): Promise<{ alerts: number }> {
  const searches = await prisma.savedSearch.findMany({
    where: { alertEnabled: true },
    include: {
      organization: {
        include: {
          members: { where: { role: "OWNER" }, take: 1 },
          subscriptions: {
            where: { status: "ACTIVE" },
            include: { plan: { include: { quotas: true } } },
            take: 1,
            orderBy: { createdAt: "desc" },
          },
        },
      },
      createdBy: true,
    },
    take: 50,
  });

  let alerts = 0;

  for (const search of searches) {
    const sub = search.organization.subscriptions[0];
    const quota = sub?.plan.quotas.find((q) => q.key === "SAVED_SEARCH_ALERTS");
    if (!quota || quota.value <= 0) continue;

    const owner = search.organization.members[0];
    if (!owner) continue;

    const viewer: Viewer = {
      user: {
        id: search.createdBy.id,
        email: search.createdBy.email,
        name: search.createdBy.name,
        emailVerified: search.createdBy.emailVerified,
        image: search.createdBy.image,
        role: search.createdBy.role,
        status: search.createdBy.status,
        locale: search.createdBy.locale,
        createdAt: search.createdBy.createdAt,
        updatedAt: search.createdBy.updatedAt,
      },
      session: {
        id: "cron",
        token: "cron",
        userId: search.createdBy.id,
        expiresAt: new Date(now.getTime() + 60_000),
      },
      role: "RECRUITER",
      organizationId: search.organizationId,
    };

    const criteria = (search.criteria ?? {}) as Record<string, unknown>;
    try {
      const query = talentSearchQuerySchema.parse({
        ...criteria,
        limit: 5,
      });
      const result = await searchRecruiterTalents(viewer, query);

      if (result.items.length === 0) {
        await prisma.savedSearch.update({
          where: { id: search.id },
          data: { lastRunAt: now },
        });
        continue;
      }

      const first = result.items[0];
      await notify(owner.userId, "COMPATIBLE_OFFER", {
        title: "Nouveaux profils pour votre alerte",
        body: `${result.items.length} talent${result.items.length > 1 ? "s" : ""} correspondent à « ${search.name} ».`,
        data: {
          deepLink: first ? deepLinkTalents(first.id) : "afrikvitae://talents",
          savedSearchId: search.id,
          count: result.items.length,
        },
      });

      await prisma.savedSearch.update({
        where: { id: search.id },
        data: { lastRunAt: now },
      });
      alerts += 1;
    } catch {
      // Plan / erreur recherche : ignorer cette alerte
    }
  }

  return { alerts };
}
