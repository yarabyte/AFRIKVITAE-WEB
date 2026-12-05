import type { Viewer } from "@/server/auth/viewer";
import { prisma } from "@/server/db";
import { NotFoundError } from "@/server/http/errors";
import {
  computeCompleteness,
  type CompletenessInput,
  type CompletenessResult,
} from "@/server/policies/completeness";
import { notify } from "@/server/notifications/dispatch";
import { getAppSetting } from "@/server/services/settings";

export async function requireCandidateProfile(viewer: Viewer) {
  if (!viewer.candidateProfileId && viewer.role === "CANDIDATE") {
    const profile = await prisma.candidateProfile.findUnique({
      where: { userId: viewer.user.id },
    });
    if (!profile) throw new NotFoundError("Profil candidat introuvable. Terminez l'onboarding.");
    return profile;
  }
  if (!viewer.candidateProfileId) {
    throw new NotFoundError("Profil candidat introuvable.");
  }
  const profile = await prisma.candidateProfile.findUnique({
    where: { id: viewer.candidateProfileId },
  });
  if (!profile || profile.userId !== viewer.user.id) {
    throw new NotFoundError("Profil candidat introuvable.");
  }
  return profile;
}

export async function refreshCandidateSearchDocument(candidateId: string): Promise<void> {
  await prisma.$executeRaw`SELECT refresh_candidate_search_document(${candidateId})`;
}

export async function loadCompletenessInput(candidateId: string): Promise<CompletenessInput> {
  const profile = await prisma.candidateProfile.findUniqueOrThrow({
    where: { id: candidateId },
    select: {
      photoKey: true,
      headline: true,
      primaryDomainId: true,
      summary: true,
      countryId: true,
      cityId: true,
      mobilityScope: true,
      availability: true,
      _count: {
        select: {
          skills: true,
          experiences: true,
          educations: true,
          certifications: true,
          languages: true,
        },
      },
    },
  });

  const cv = await prisma.candidateDocument.findFirst({
    where: { candidateId, kind: "CV", isCurrent: true },
    select: { id: true },
  });

  return {
    hasPhoto: Boolean(profile.photoKey),
    hasHeadline: Boolean(profile.headline?.trim()),
    hasPrimaryDomain: Boolean(profile.primaryDomainId),
    summaryLength: profile.summary?.trim().length ?? 0,
    skillsCount: profile._count.skills,
    experiencesCount: profile._count.experiences,
    educationsCount: profile._count.educations,
    certificationsCount: profile._count.certifications,
    languagesCount: profile._count.languages,
    hasCv: Boolean(cv),
    hasCountry: Boolean(profile.countryId),
    hasCity: Boolean(profile.cityId),
    hasMobilityScope: Boolean(profile.mobilityScope),
    availabilityDefined: profile.availability !== "TO_DEFINE",
  };
}

function containsForbiddenWord(text: string, words: string[]): boolean {
  if (words.length === 0 || !text) return false;
  const lower = text.toLowerCase();
  return words.some((w) => w.trim() && lower.includes(w.trim().toLowerCase()));
}

/**
 * Recalcule complétude, met à jour le score, applique la modération auto, refresh tsvector.
 */
export async function afterCandidateMutation(
  candidateId: string,
  userId: string,
  options?: { significant?: boolean },
): Promise<CompletenessResult> {
  const input = await loadCompletenessInput(candidateId);
  const completeness = computeCompleteness(input);

  const profile = await prisma.candidateProfile.findUniqueOrThrow({
    where: { id: candidateId },
    select: {
      moderationStatus: true,
      headline: true,
      summary: true,
      publishedAt: true,
    },
  });

  const autoApprove = await getAppSetting("moderation.candidateAutoApprove", true);
  const minCompleteness = await getAppSetting("moderation.candidateMinCompleteness", 60);
  const forbiddenWords = await getAppSetting<string[]>("moderation.forbiddenWords", []);

  const textBlob = `${profile.headline ?? ""} ${profile.summary ?? ""}`;
  const hasForbidden = containsForbiddenWord(textBlob, forbiddenWords);

  let nextStatus = profile.moderationStatus;
  if (options?.significant !== false) {
    if (autoApprove && completeness.score >= minCompleteness && !hasForbidden) {
      nextStatus = "APPROVED";
    } else if (completeness.score < minCompleteness || hasForbidden) {
      nextStatus = "PENDING";
    }
  }

  const statusChanged = nextStatus !== profile.moderationStatus;

  await prisma.candidateProfile.update({
    where: { id: candidateId },
    data: {
      completeness: completeness.score,
      moderationStatus: nextStatus,
      ...(nextStatus === "APPROVED" && !profile.publishedAt ? { publishedAt: new Date() } : {}),
    },
  });

  await refreshCandidateSearchDocument(candidateId);

  if (statusChanged) {
    const activated = nextStatus === "APPROVED";
    await notify(userId, "PROFILE_STATUS_CHANGED", {
      title: activated ? "Profil validé" : "Profil en cours de validation",
      body: activated
        ? "Votre profil est visible auprès des recruteurs."
        : "Votre profil est en attente de validation.",
      data: { moderationStatus: nextStatus },
    });
  }

  return completeness;
}

export function slugifySkill(name: string): string {
  return name
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 80);
}

export async function loadCompletenessPayload(candidateId: string): Promise<CompletenessResult> {
  const input = await loadCompletenessInput(candidateId);
  return computeCompleteness(input);
}
