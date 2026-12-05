import { deepLinkContactRequests } from "@/lib/deep-link";
import type { Viewer } from "@/server/auth/viewer";
import { prisma } from "@/server/db";
import { ConflictError, NotFoundError, ValidationError } from "@/server/http/errors";
import { notify } from "@/server/notifications/dispatch";
import { getEntitlements } from "@/server/policies/entitlements";
import { projectCandidate } from "@/server/policies/project-candidate";
import { getAppSetting } from "@/server/services/settings";
import {
  loadCandidatesByIds,
  requireOrganizationId,
  resolvePhotoUrl,
  toProjectable,
} from "@/server/services/recruiter-helpers";
import type { TalentCard } from "@/schemas/talent";

/**
 * Présélection AFRIKVITAE (admin) — W15 exposera la route ; service prêt ici.
 */
export async function proposeConfidentialCandidates(
  offerId: string,
  candidateIds: string[],
  adminId: string,
): Promise<{ created: number }> {
  if (candidateIds.length === 0) {
    throw new ValidationError("Aucun candidat proposé.");
  }

  const offer = await prisma.offer.findUnique({
    where: { id: offerId },
    include: { organization: true },
  });
  if (!offer) throw new NotFoundError("Offre introuvable.");
  if (offer.diffusionMode !== "CONFIDENTIAL") {
    throw new ConflictError("Cette offre n'est pas en mode confidentiel.");
  }

  const expiresDays = await getAppSetting<number>("contactRequest.expiresDays", 30);
  const expiresAt = new Date();
  expiresAt.setUTCDate(expiresAt.getUTCDate() + expiresDays);

  let created = 0;
  for (const candidateId of candidateIds) {
    const profile = await prisma.candidateProfile.findUnique({
      where: { id: candidateId },
      select: { id: true, userId: true },
    });
    if (!profile) continue;

    await prisma.$transaction(async (tx) => {
      await tx.confidentialShortlistEntry.upsert({
        where: {
          offerId_candidateId: { offerId, candidateId },
        },
        create: {
          offerId,
          candidateId,
          proposedById: adminId,
          status: "PROPOSED",
        },
        update: { status: "PROPOSED", proposedById: adminId },
      });

      await tx.contactRequest.create({
        data: {
          organizationId: offer.organizationId,
          senderId: adminId,
          candidateId,
          offerId,
          isConfidential: true,
          message: `Recherche confidentielle · ${offer.organization.name}`,
          expiresAt,
        },
      });
    });

    await notify(profile.userId, "NEW_CONTACT_REQUEST", {
      title: "Recherche confidentielle",
      body: `Recherche confidentielle · ${offer.organization.name}`,
      data: {
        deepLink: deepLinkContactRequests(),
        offerId,
        candidateId,
        confidential: true,
      },
    });
    created += 1;
  }

  return { created };
}

/**
 * Quand un candidat accepte une ContactRequest confidentielle (appelé depuis W07 / contact).
 */
export async function onConfidentialContactAccepted(
  offerId: string,
  candidateId: string,
): Promise<void> {
  const entry = await prisma.confidentialShortlistEntry.findUnique({
    where: { offerId_candidateId: { offerId, candidateId } },
  });
  if (!entry) return;
  await prisma.confidentialShortlistEntry.update({
    where: { id: entry.id },
    data: { status: "CANDIDATE_ACCEPTED" },
  });
  await prisma.confidentialShortlistEntry.update({
    where: { id: entry.id },
    data: { status: "SHARED_WITH_RECRUITER" },
  });
}

export async function getConfidentialShortlist(viewer: Viewer, offerId: string) {
  const organizationId = requireOrganizationId(viewer);
  const offer = await prisma.offer.findFirst({
    where: { id: offerId, organizationId },
  });
  if (!offer) throw new NotFoundError("Offre introuvable.");

  const entries = await prisma.confidentialShortlistEntry.findMany({
    where: { offerId },
    orderBy: { createdAt: "asc" },
  });

  const entitlements = await getEntitlements(viewer);
  const loaded = await loadCandidatesByIds(entries.map((e) => e.candidateId));
  const byId = new Map(loaded.map((c) => [c.id, c]));

  const items = [];
  for (const entry of entries) {
    const candidate = byId.get(entry.candidateId);
    let talent: TalentCard | null = null;
    if (
      candidate &&
      (entry.status === "SHARED_WITH_RECRUITER" || entry.status === "CANDIDATE_ACCEPTED")
    ) {
      const photoUrl = await resolvePhotoUrl(candidate.photoKey);
      talent = projectCandidate(toProjectable(candidate), {
        level: "CARD",
        viewerEntitlements: entitlements,
        photoUrl,
      }) as TalentCard;
    }
    items.push({
      id: entry.id,
      candidateId: entry.candidateId,
      status: entry.status,
      note: entry.note,
      talent,
      createdAt: entry.createdAt.toISOString(),
    });
  }

  const pendingCount = entries.filter(
    (e) => e.status === "PROPOSED" || e.status === "CANDIDATE_ACCEPTED",
  ).length;

  return {
    items,
    pendingCount,
    summaryFr:
      pendingCount > 0
        ? `${pendingCount} expert${pendingCount > 1 ? "s" : ""} présélectionné${pendingCount > 1 ? "s" : ""} par AFRIKVITAE en attente d'accord`
        : "Aucun expert en attente d'accord",
  };
}
