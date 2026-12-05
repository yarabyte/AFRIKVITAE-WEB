/**
 * Diffusion ciblée : notifie les candidats compatibles (score ≥ seuil).
 * Appelé en fire-and-forget à la publication ; cron W08 pourra relancer.
 */

import { deepLinkOffers } from "@/lib/deep-link";
import { prisma } from "@/server/db";
import { notify } from "@/server/notifications/dispatch";
import { DEFAULT_MATCHING_WEIGHTS, type MatchingWeights } from "@/server/services/matching.service";
import { scoreCandidateAgainstOffer } from "@/server/services/offer-matching";
import { loadCandidatesByIds } from "@/server/services/recruiter-helpers";
import { getAppSetting } from "@/server/services/settings";
import { logger } from "@/server/logger";

async function candidateHasInstantAlerts(userId: string): Promise<boolean> {
  const sub = await prisma.subscription.findFirst({
    where: { candidateUserId: userId, status: "ACTIVE" },
    include: { plan: { include: { quotas: true } } },
    orderBy: { createdAt: "desc" },
  });
  const quota = sub?.plan.quotas.find((q) => q.key === "INSTANT_ALERTS");
  return (quota?.value ?? 0) > 0;
}

export async function notifyCompatibleCandidates(offerId: string): Promise<void> {
  try {
    const offer = await prisma.offer.findUnique({
      where: { id: offerId },
      include: {
        skills: { select: { skillId: true, isMandatory: true } },
        languages: { select: { languageId: true, isMandatory: true } },
        organization: { select: { name: true } },
      },
    });
    if (!offer || offer.status !== "PUBLISHED" || offer.diffusionMode !== "PUBLIC_TARGETED") {
      return;
    }

    const minScore = await getAppSetting<number>("offers.compatibleMatchMinScore", 80);
    const weights = await getAppSetting<MatchingWeights>(
      "matching.weights",
      DEFAULT_MATCHING_WEIGHTS,
    );

    // Candidats visibles (échantillon raisonnable V1 — index domaine)
    const profiles = await prisma.candidateProfile.findMany({
      where: {
        isActive: true,
        isSearchable: true,
        moderationStatus: "APPROVED",
        user: { status: "ACTIVE" },
        ...(offer.domainId
          ? {
              OR: [
                { primaryDomainId: offer.domainId },
                { secondaryDomains: { some: { domainId: offer.domainId } } },
              ],
            }
          : {}),
      },
      select: { id: true, userId: true },
      take: 500,
    });

    const loaded = await loadCandidatesByIds(profiles.map((p) => p.id));
    const byId = new Map(loaded.map((c) => [c.id, c]));

    for (const profile of profiles) {
      const candidate = byId.get(profile.id);
      if (!candidate) continue;
      const match = scoreCandidateAgainstOffer(candidate, offer, weights);
      if (match.score < minScore) continue;

      const instant = await candidateHasInstantAlerts(profile.userId);

      await notify(
        profile.userId,
        "COMPATIBLE_OFFER",
        {
          title: `Offre compatible à ${match.score} %`,
          body: `${offer.title} · ${offer.organization.name}`,
          data: {
            deepLink: deepLinkOffers(offer.id),
            offerId: offer.id,
            matchScore: match.score,
            matchReasons: match.reasons,
          },
        },
        instant ? undefined : { skipPush: true, skipEmail: true },
      );
    }
  } catch (error) {
    logger.error({ err: error, offerId }, "notifyCompatibleCandidates failed");
  }
}
