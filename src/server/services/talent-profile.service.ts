import type { z } from "zod";

import { deepLinkNotifications } from "@/lib/deep-link";
import type {
  TalentCvResponse,
  TalentProfileResponse,
  viewedTalentsResponseSchema,
} from "@/schemas/recruiter";
import type { TalentCard } from "@/schemas/talent";
import type { Viewer } from "@/server/auth/viewer";
import { prisma } from "@/server/db";
import { ForbiddenError, NotFoundError } from "@/server/http/errors";
import { currentPeriodKey, startOfUtcDay } from "@/lib/period";
import {
  consumeQuota,
  getEntitlements,
  hasFeature,
  requireFeature,
} from "@/server/policies/entitlements";
import { canDownloadCandidateCv, projectCandidate } from "@/server/policies/project-candidate";
import { audit } from "@/server/services/audit";
import { incrementProfileViews } from "@/server/services/candidate-stats.service";
import {
  assertCandidateVisible,
  loadCandidatesByIds,
  requireOrganizationId,
  resolvePhotoUrl,
  toProjectable,
} from "@/server/services/recruiter-helpers";
import { notify } from "@/server/notifications/dispatch";
import { createDownloadUrl } from "@/server/storage/uploads";

async function maybeNotifyAggregatedView(candidateUserId: string): Promise<void> {
  const dayStart = startOfUtcDay();
  const existing = await prisma.notification.findFirst({
    where: {
      userId: candidateUserId,
      type: "PROFILE_VIEWED",
      createdAt: { gte: dayStart },
    },
  });
  if (existing) return;

  await notify(
    candidateUserId,
    "PROFILE_VIEWED",
    {
      title: "Votre profil a été consulté",
      body: "Des recruteurs ont consulté votre fiche aujourd'hui.",
      data: { deepLink: deepLinkNotifications(), aggregated: true },
    },
    { skipEmail: true, skipPush: true },
  );
}

export async function getTalentProfile(
  viewer: Viewer,
  candidateId: string,
  ctx?: { request?: Request; requestId?: string },
): Promise<TalentProfileResponse> {
  const organizationId = requireOrganizationId(viewer);
  const entitlements = await getEntitlements(viewer);
  const candidate = await assertCandidateVisible(candidateId, organizationId);
  const periodKey = currentPeriodKey();

  const existingView = await prisma.profileView.findUnique({
    where: {
      organizationId_candidateId_periodKey: {
        organizationId,
        candidateId,
        periodKey,
      },
    },
  });

  const level = hasFeature(entitlements, "CV_DOWNLOAD") ? "FULL" : "LIMITED";

  if (!existingView) {
    await prisma.$transaction(async (tx) => {
      await consumeQuota(
        { subjectType: "ORGANIZATION", subjectId: organizationId },
        "PROFILE_VIEWS_PER_MONTH",
        { periodKey, tx },
      );
      await tx.profileView.create({
        data: {
          organizationId,
          viewerUserId: viewer.user.id,
          candidateId,
          level,
          periodKey,
        },
      });
    });
    void incrementProfileViews(candidateId);
    void maybeNotifyAggregatedView(candidate.userId);
  }

  if (level === "FULL") {
    await audit(
      { viewer, request: ctx?.request, requestId: ctx?.requestId },
      "PROFILE_VIEWED_FULL",
      { type: "CandidateProfile", id: candidateId },
      { organizationId, level },
    );
  }

  const [photoUrl, favorite, contact] = await Promise.all([
    resolvePhotoUrl(candidate.photoKey),
    prisma.favorite.findFirst({
      where: { organizationId, candidateId },
      select: { id: true },
    }),
    prisma.contactRequest.findFirst({
      where: { organizationId, candidateId },
      orderBy: { createdAt: "desc" },
      select: { status: true },
    }),
  ]);

  const hasAcceptedContact = contact?.status === "ACCEPTED";
  const talent = projectCandidate(toProjectable(candidate), {
    level,
    viewerEntitlements: entitlements,
    hasAcceptedContact,
    photoUrl,
  });

  const hasCv = candidate.documents.some((d) => d.kind === "CV" && d.isCurrent);

  return {
    talent: talent as TalentProfileResponse["talent"],
    actions: {
      canDownloadCv: canDownloadCandidateCv(
        { cvVisibility: candidate.cvVisibility, hasCurrentCv: hasCv },
        entitlements,
        hasAcceptedContact,
      ),
      canContact: hasFeature(entitlements, "MESSAGING"),
      isFavorite: Boolean(favorite),
      contactStatus: contact?.status ?? null,
    },
  };
}

export async function downloadTalentCv(
  viewer: Viewer,
  candidateId: string,
  ctx?: { request?: Request; requestId?: string },
): Promise<TalentCvResponse> {
  const organizationId = requireOrganizationId(viewer);
  const entitlements = await getEntitlements(viewer);
  requireFeature(
    entitlements,
    "CV_DOWNLOAD",
    "Le téléchargement de CV nécessite une formule Premium.",
  );

  const candidate = await assertCandidateVisible(candidateId, organizationId);
  const contact = await prisma.contactRequest.findFirst({
    where: { organizationId, candidateId, status: "ACCEPTED" },
    select: { id: true },
  });
  const hasAcceptedContact = Boolean(contact);
  const doc = candidate.documents.find((d) => d.kind === "CV" && d.isCurrent);
  if (!doc) {
    throw new NotFoundError("Aucun CV disponible.");
  }

  if (
    !canDownloadCandidateCv(
      { cvVisibility: candidate.cvVisibility, hasCurrentCv: true },
      entitlements,
      hasAcceptedContact,
    )
  ) {
    throw new ForbiddenError("Le candidat n'autorise pas le téléchargement de son CV.");
  }

  const { downloadUrl, expiresIn } = await createDownloadUrl(doc.storageKey);

  await audit(
    { viewer, request: ctx?.request, requestId: ctx?.requestId },
    "CV_DOWNLOADED",
    { type: "CandidateProfile", id: candidateId },
    { organizationId, storageKey: doc.storageKey },
  );

  // Événement sur candidature éventuelle
  const application = await prisma.application.findFirst({
    where: {
      candidateId,
      offer: { organizationId },
    },
    orderBy: { createdAt: "desc" },
  });
  if (application) {
    await prisma.applicationEvent.create({
      data: {
        applicationId: application.id,
        type: "CV_VIEWED",
        visibleToCandidate: true,
        actorId: viewer.user.id,
      },
    });
  }

  return {
    downloadUrl,
    expiresIn,
    fileName: doc.fileName,
  };
}

export async function listViewedTalents(
  viewer: Viewer,
  query: { cursor?: string; limit?: number },
): Promise<z.infer<typeof viewedTalentsResponseSchema>> {
  const organizationId = requireOrganizationId(viewer);
  const entitlements = await getEntitlements(viewer);
  const limit = query.limit ?? 20;

  const views = await prisma.profileView.findMany({
    where: {
      organizationId,
      ...(query.cursor ? { id: { lt: query.cursor } } : {}),
    },
    orderBy: [{ createdAt: "desc" }, { id: "desc" }],
    take: limit + 1,
  });

  const hasMore = views.length > limit;
  const page = hasMore ? views.slice(0, limit) : views;
  const candidateIds = page.map((v) => v.candidateId);
  const loaded = await loadCandidatesByIds(candidateIds);
  const byId = new Map(loaded.map((c) => [c.id, c]));

  const items: Array<TalentCard & { viewedAt: string; viewLevel: "LIMITED" | "FULL" }> = [];
  for (const view of page) {
    const candidate = byId.get(view.candidateId);
    if (!candidate) continue;
    const photoUrl = await resolvePhotoUrl(candidate.photoKey);
    const card = projectCandidate(toProjectable(candidate), {
      level: "CARD",
      viewerEntitlements: entitlements,
      photoUrl,
    }) as TalentCard;
    items.push({
      ...card,
      viewedAt: view.createdAt.toISOString(),
      viewLevel: view.level,
    });
  }

  return {
    items,
    nextCursor: hasMore ? (page[page.length - 1]?.id ?? null) : null,
  };
}
