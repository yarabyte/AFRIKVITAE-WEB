import type { z } from "zod";

import { deepLinkContactRequests, deepLinkMessages } from "@/lib/deep-link";
import type {
  candidateContactRequestsQuerySchema,
  createContactRequestBodySchema,
} from "@/schemas/messaging";
import type { Viewer } from "@/server/auth/viewer";
import { prisma } from "@/server/db";
import { ConflictError, ForbiddenError, NotFoundError } from "@/server/http/errors";
import { notify } from "@/server/notifications/dispatch";
import {
  consumeQuota,
  entitlementsSubject,
  getEntitlements,
  requireFeature,
} from "@/server/policies/entitlements";
import { onConfidentialContactAccepted } from "@/server/services/confidential-shortlist.service";
import { assertCandidateVisible, requireOrganizationId } from "@/server/services/recruiter-helpers";
import { requireCandidateProfile } from "@/server/services/candidate-helpers";
import { getAppSetting } from "@/server/services/settings";
import { createConversationFromContact } from "@/server/services/conversation.service";

type CreateBody = z.infer<typeof createContactRequestBodySchema>;
type ListQuery = z.infer<typeof candidateContactRequestsQuerySchema>;

function relativeTimeFr(date: Date): string {
  const diffMs = Date.now() - date.getTime();
  const mins = Math.floor(diffMs / 60_000);
  if (mins < 1) return "À l'instant";
  if (mins < 60) return `Il y a ${mins} min`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `Il y a ${hours} h`;
  const days = Math.floor(hours / 24);
  if (days === 1) return "Hier";
  return `Il y a ${days} j`;
}

function excerpt(message: string, max = 120): string {
  const t = message.trim().replace(/\s+/g, " ");
  return t.length <= max ? t : `${t.slice(0, max - 1)}…`;
}

export async function createContactRequest(viewer: Viewer, body: CreateBody) {
  const organizationId = requireOrganizationId(viewer);
  const entitlements = await getEntitlements(viewer);
  requireFeature(
    entitlements,
    "MESSAGING",
    "L'initiation de contact nécessite une formule Premium.",
  );

  const requiresVerified = await getAppSetting<boolean>(
    "moderation.recruiterMessagingRequiresVerified",
    true,
  );
  const org = await prisma.organization.findUniqueOrThrow({
    where: { id: organizationId },
  });
  if (requiresVerified && org.verificationStatus !== "VERIFIED") {
    throw new ForbiddenError("Votre organisation doit être vérifiée pour contacter des talents.");
  }

  await assertCandidateVisible(body.candidateId, organizationId);

  if (body.offerId) {
    const offer = await prisma.offer.findFirst({
      where: { id: body.offerId, organizationId },
    });
    if (!offer) throw new NotFoundError("Offre liée introuvable.");
  }

  const pending = await prisma.contactRequest.findFirst({
    where: {
      organizationId,
      candidateId: body.candidateId,
      status: "PENDING",
    },
  });
  if (pending) {
    throw new ConflictError("Une sollicitation est déjà en attente pour ce talent.");
  }

  const subject = entitlementsSubject(viewer);
  if (!subject) throw new ForbiddenError();

  const expiresDays = await getAppSetting<number>("contactRequest.expiresDays", 30);
  const expiresAt = new Date();
  expiresAt.setUTCDate(expiresAt.getUTCDate() + expiresDays);

  const request = await prisma.$transaction(async (tx) => {
    await consumeQuota(subject, "CONTACT_REQUESTS_PER_MONTH", { tx });
    return tx.contactRequest.create({
      data: {
        organizationId,
        senderId: viewer.user.id,
        candidateId: body.candidateId,
        offerId: body.offerId ?? null,
        message: body.message,
        status: "PENDING",
        expiresAt,
      },
    });
  });

  const candidate = await prisma.candidateProfile.findUniqueOrThrow({
    where: { id: body.candidateId },
    select: { userId: true },
  });

  await notify(candidate.userId, "NEW_CONTACT_REQUEST", {
    title: "Nouvelle sollicitation",
    body: `${org.name} souhaite entrer en contact avec vous.`,
    data: {
      deepLink: deepLinkContactRequests(request.id),
      contactRequestId: request.id,
      organizationId,
    },
  });

  return {
    id: request.id,
    candidateId: request.candidateId,
    organizationId: request.organizationId,
    offerId: request.offerId,
    status: request.status,
    expiresAt: request.expiresAt.toISOString(),
    createdAt: request.createdAt.toISOString(),
  };
}

export async function listCandidateContactRequests(viewer: Viewer, query: ListQuery) {
  const profile = await requireCandidateProfile(viewer);
  const limit = query.limit ?? 20;

  const [rows, pendingCount] = await Promise.all([
    prisma.contactRequest.findMany({
      where: {
        candidateId: profile.id,
        ...(query.status ? { status: query.status } : {}),
        ...(query.cursor ? { id: { lt: query.cursor } } : {}),
      },
      orderBy: [{ createdAt: "desc" }, { id: "desc" }],
      take: limit + 1,
      include: {
        organization: {
          include: { city: { select: { nameFr: true } } },
        },
        offer: { select: { title: true } },
      },
    }),
    prisma.contactRequest.count({
      where: { candidateId: profile.id, status: "PENDING" },
    }),
  ]);

  const hasMore = rows.length > limit;
  const page = hasMore ? rows.slice(0, limit) : rows;

  return {
    items: page.map((r) => ({
      id: r.id,
      status: r.status,
      message: r.message,
      messageExcerpt: excerpt(r.message),
      isConfidential: r.isConfidential,
      confidentialBadgeFr: r.isConfidential ? "Recherche confidentielle" : null,
      organizationId: r.organizationId,
      organizationName: r.organization.name,
      organizationCityNameFr: r.organization.city?.nameFr ?? null,
      offerTitle: r.offer?.title ?? null,
      createdAt: r.createdAt.toISOString(),
      relativeTimeFr: relativeTimeFr(r.createdAt),
    })),
    nextCursor: hasMore ? (page[page.length - 1]?.id ?? null) : null,
    pendingCount,
  };
}

export async function acceptContactRequest(viewer: Viewer, requestId: string) {
  const profile = await requireCandidateProfile(viewer);
  const request = await prisma.contactRequest.findFirst({
    where: { id: requestId, candidateId: profile.id },
  });
  if (!request) throw new NotFoundError("Sollicitation introuvable.");
  if (request.status !== "PENDING") {
    throw new ConflictError("Cette sollicitation a déjà été traitée.");
  }

  const orgSub = await prisma.subscription.findFirst({
    where: { organizationId: request.organizationId, status: "ACTIVE" },
    include: { plan: { include: { quotas: true } } },
    orderBy: { createdAt: "desc" },
  });
  const teamMax = orgSub?.plan.quotas.find((q) => q.key === "TEAM_MEMBERS_MAX")?.value ?? 1;
  const includeOrgMembers = teamMax > 1 || teamMax < 0;

  const conversationId = await prisma.$transaction(async (tx) => {
    await tx.contactRequest.update({
      where: { id: requestId },
      data: { status: "ACCEPTED", respondedAt: new Date() },
    });
    return createConversationFromContact(tx, {
      contactRequestId: request.id,
      candidateUserId: viewer.user.id,
      recruiterUserId: request.senderId,
      organizationId: request.organizationId,
      initialMessage: request.message,
      initialSenderId: request.senderId,
      includeOrgMembers,
    });
  });

  if (request.offerId && request.isConfidential) {
    await onConfidentialContactAccepted(request.offerId, profile.id);
  }

  await notify(request.senderId, "CONTACT_REQUEST_RESPONSE", {
    title: "Réponse à une demande de contact",
    body: "Votre sollicitation a été acceptée. Vous pouvez échanger en messagerie.",
    data: {
      deepLink: deepLinkMessages(conversationId),
      contactRequestId: request.id,
      conversationId,
      status: "ACCEPTED",
    },
  });

  return { id: requestId, status: "ACCEPTED" as const, conversationId };
}

export async function ignoreContactRequest(viewer: Viewer, requestId: string) {
  const profile = await requireCandidateProfile(viewer);
  const request = await prisma.contactRequest.findFirst({
    where: { id: requestId, candidateId: profile.id },
  });
  if (!request) throw new NotFoundError("Sollicitation introuvable.");
  if (request.status !== "PENDING") {
    throw new ConflictError("Cette sollicitation a déjà été traitée.");
  }

  await prisma.contactRequest.update({
    where: { id: requestId },
    data: { status: "IGNORED", respondedAt: new Date() },
  });

  return { id: requestId, status: "IGNORED" as const, conversationId: null };
}

export async function blockContactRequest(viewer: Viewer, requestId: string) {
  const profile = await requireCandidateProfile(viewer);
  const request = await prisma.contactRequest.findFirst({
    where: { id: requestId, candidateId: profile.id },
  });
  if (!request) throw new NotFoundError("Sollicitation introuvable.");
  if (request.status !== "PENDING" && request.status !== "ACCEPTED") {
    throw new ConflictError("Cette sollicitation ne peut plus être bloquée ainsi.");
  }

  await prisma.$transaction(async (tx) => {
    await tx.contactRequest.update({
      where: { id: requestId },
      data: { status: "BLOCKED", respondedAt: new Date() },
    });
    await tx.block.upsert({
      where: {
        candidateId_organizationId: {
          candidateId: profile.id,
          organizationId: request.organizationId,
        },
      },
      create: {
        candidateId: profile.id,
        organizationId: request.organizationId,
        reason: "BLOCKED_VIA_CONTACT_REQUEST",
      },
      update: {},
    });
  });

  return { id: requestId, status: "BLOCKED" as const, conversationId: null };
}
