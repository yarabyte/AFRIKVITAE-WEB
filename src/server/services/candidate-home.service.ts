import type { Viewer } from "@/server/auth/viewer";
import { prisma } from "@/server/db";
import { topCompletenessHint } from "@/server/policies/completeness";
import { createDownloadUrl } from "@/server/storage";
import {
  loadCompletenessPayload,
  requireCandidateProfile,
} from "@/server/services/candidate-helpers";
import { availabilityLabelFr, mobilityScopeLabelFr } from "@/server/services/candidate-labels";
import { listTopCompatibleOffers } from "@/server/services/candidate-offers.service";
import { getCandidateVisibilityStats } from "@/server/services/candidate-stats.service";

export async function getCandidateHome(viewer: Viewer) {
  const profile = await requireCandidateProfile(viewer);
  const [city, country, completeness, stats, unread, compatibleOffers] = await Promise.all([
    profile.cityId ? prisma.city.findUnique({ where: { id: profile.cityId } }) : null,
    profile.countryId ? prisma.country.findUnique({ where: { id: profile.countryId } }) : null,
    loadCompletenessPayload(profile.id),
    getCandidateVisibilityStats(viewer),
    prisma.notification.count({
      where: { userId: viewer.user.id, readAt: null },
    }),
    listTopCompatibleOffers(viewer, 3),
  ]);

  let photoUrl: string | null = null;
  if (profile.photoKey) {
    const signed = await createDownloadUrl(profile.photoKey, 300);
    photoUrl = signed.downloadUrl;
  }

  const cityName = city?.nameFr ?? null;
  const countryName = country?.nameFr ?? null;
  const locationParts = [cityName, countryName].filter(Boolean);
  const locationCore = locationParts.length > 0 ? locationParts.join(", ") : null;
  const mobilityLabel = mobilityScopeLabelFr(profile.mobilityScope);
  const locationLine = locationCore
    ? `${locationCore} · Mobilité ${mobilityLabel}`
    : `Mobilité ${mobilityLabel}`;

  return {
    identity: {
      firstName: profile.firstName,
      lastName: profile.lastName,
      photoUrl,
      availability: profile.availability,
      availabilityLabelFr: availabilityLabelFr(profile.availability),
      city: cityName,
      country: countryName,
      locationLine,
      mobilityScope: profile.mobilityScope,
      mobilityLabelFr: mobilityLabel,
    },
    completeness: {
      score: completeness.score,
      missing: completeness.missing,
      topHintFr: topCompletenessHint(completeness),
    },
    stats: {
      profileViews30d: stats.profileViews30d,
      searchAppearances30d: stats.searchAppearances30d,
    },
    unreadNotificationsCount: unread,
    compatibleOffers,
  };
}
