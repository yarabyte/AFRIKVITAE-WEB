import type { Prisma } from "@/generated/prisma/client";

import { deepLinkMessages } from "@/lib/deep-link";
import type { Viewer } from "@/server/auth/viewer";
import { prisma } from "@/server/db";
import { ForbiddenError, NotFoundError } from "@/server/http/errors";
import { notify } from "@/server/notifications/dispatch";
import { getEntitlements } from "@/server/policies/entitlements";
import { detectsContactInfo } from "@/server/services/contact-info-detect";
import { requireOrganizationId, resolvePhotoUrl } from "@/server/services/recruiter-helpers";

type Tx = Prisma.TransactionClient;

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

function initials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  const a = parts[0]?.[0] ?? "?";
  const b = parts.length > 1 ? (parts[parts.length - 1]?.[0] ?? "") : "";
  return `${a}${b}`.toUpperCase();
}

export async function createConversationFromContact(
  tx: Tx,
  input: {
    contactRequestId: string;
    candidateUserId: string;
    recruiterUserId: string;
    organizationId: string;
    initialMessage: string;
    initialSenderId: string;
    /** Plan Pro : ajouter tous les membres de l'organisation. */
    includeOrgMembers?: boolean;
  },
): Promise<string> {
  const participantIds = new Set<string>([input.candidateUserId, input.recruiterUserId]);

  if (input.includeOrgMembers) {
    const members = await tx.organizationMember.findMany({
      where: { organizationId: input.organizationId },
      select: { userId: true },
    });
    for (const m of members) participantIds.add(m.userId);
  }

  const conversation = await tx.conversation.create({
    data: {
      contactRequestId: input.contactRequestId,
      participants: {
        create: [...participantIds].map((userId) => ({ userId })),
      },
      messages: {
        create: {
          senderId: input.initialSenderId,
          body: input.initialMessage,
        },
      },
    },
  });

  return conversation.id;
}

async function requireParticipant(viewer: Viewer, conversationId: string) {
  const participation = await prisma.conversationParticipant.findUnique({
    where: {
      conversationId_userId: {
        conversationId,
        userId: viewer.user.id,
      },
    },
    include: {
      conversation: {
        include: {
          contactRequest: true,
          application: true,
          participants: {
            include: { user: { select: { id: true, name: true, role: true } } },
          },
          messages: {
            where: { deletedAt: null },
            orderBy: { createdAt: "desc" },
            take: 1,
          },
        },
      },
    },
  });
  if (!participation) throw new NotFoundError("Conversation introuvable.");
  return participation;
}

export async function listConversations(
  viewer: Viewer,
  query: { cursor?: string; limit?: number },
) {
  const limit = query.limit ?? 20;
  const participations = await prisma.conversationParticipant.findMany({
    where: {
      userId: viewer.user.id,
      ...(query.cursor ? { conversationId: { lt: query.cursor } } : {}),
    },
    orderBy: [{ conversation: { updatedAt: "desc" } }, { conversationId: "desc" }],
    take: limit + 1,
    include: {
      conversation: {
        include: {
          contactRequest: {
            include: {
              organization: { select: { name: true, logoKey: true } },
              candidate: { select: { firstName: true, lastName: true, photoKey: true } },
            },
          },
          application: {
            include: {
              offer: {
                include: { organization: { select: { name: true, logoKey: true } } },
              },
              candidate: {
                select: { firstName: true, lastName: true, photoKey: true, userId: true },
              },
            },
          },
          participants: {
            include: { user: { select: { id: true, name: true } } },
          },
          messages: {
            where: { deletedAt: null },
            orderBy: { createdAt: "desc" },
            take: 1,
          },
        },
      },
    },
  });

  const hasMore = participations.length > limit;
  const page = hasMore ? participations.slice(0, limit) : participations;

  const items = [];
  for (const p of page) {
    const conv = p.conversation;
    const last = conv.messages[0] ?? null;
    const peer = conv.participants.find((x) => x.userId !== viewer.user.id);
    let peerName = peer?.user.name ?? "Discussion";
    let peerLogoKey: string | null = null;
    let peerPhotoKey: string | null = null;

    if (viewer.role === "CANDIDATE") {
      peerName =
        conv.contactRequest?.organization.name ??
        conv.application?.offer.organization.name ??
        peerName;
      peerLogoKey =
        conv.contactRequest?.organization.logoKey ??
        conv.application?.offer.organization.logoKey ??
        null;
    } else {
      const cand = conv.contactRequest?.candidate ?? conv.application?.candidate ?? null;
      if (cand) {
        peerName = `${cand.firstName} ${cand.lastName}`.trim();
        peerPhotoKey = cand.photoKey;
      }
    }

    const unreadCount = await prisma.message.count({
      where: {
        conversationId: conv.id,
        deletedAt: null,
        senderId: { not: viewer.user.id },
        ...(p.lastReadAt ? { createdAt: { gt: p.lastReadAt } } : {}),
      },
    });

    const logoOrPhoto = peerLogoKey ?? peerPhotoKey;
    items.push({
      id: conv.id,
      peerName,
      peerInitials: initials(peerName),
      peerLogoUrl: await resolvePhotoUrl(logoOrPhoto),
      lastMessageBody: last?.body ?? null,
      lastMessageAt: last?.createdAt.toISOString() ?? null,
      relativeTimeFr: last ? relativeTimeFr(last.createdAt) : null,
      unreadCount,
    });
  }

  return {
    items,
    nextCursor: hasMore ? (page[page.length - 1]?.conversationId ?? null) : null,
  };
}

export async function listMessages(
  viewer: Viewer,
  conversationId: string,
  query: { cursor?: string; limit?: number },
) {
  await requireParticipant(viewer, conversationId);
  const limit = query.limit ?? 30;

  const messages = await prisma.message.findMany({
    where: {
      conversationId,
      deletedAt: null,
      ...(query.cursor ? { id: { lt: query.cursor } } : {}),
    },
    orderBy: [{ createdAt: "desc" }, { id: "desc" }],
    take: limit + 1,
  });

  const hasMore = messages.length > limit;
  const page = hasMore ? messages.slice(0, limit) : messages;
  // Chronological for UI
  const chronological = [...page].reverse();

  return {
    items: chronological.map((m) => ({
      id: m.id,
      conversationId: m.conversationId,
      senderId: m.senderId,
      body: m.body,
      createdAt: m.createdAt.toISOString(),
      isMine: m.senderId === viewer.user.id,
    })),
    nextCursor: hasMore ? (page[page.length - 1]?.id ?? null) : null,
  };
}

export async function sendMessage(viewer: Viewer, conversationId: string, body: string) {
  const participation = await requireParticipant(viewer, conversationId);
  const conv = participation.conversation;

  // Consentement : conversation liée à contact ACCEPTÉ ou à une candidature
  if (conv.contactRequestId) {
    const cr = conv.contactRequest;
    if (!cr || cr.status !== "ACCEPTED") {
      throw new ForbiddenError(
        "La messagerie n'est disponible qu'après acceptation de la sollicitation.",
      );
    }
  } else if (!conv.applicationId) {
    throw new ForbiddenError("Conversation invalide.");
  }

  const isRecruiter = viewer.role === "RECRUITER";
  const existingRecruiterMessages = isRecruiter
    ? await prisma.message.count({
        where: {
          conversationId,
          senderId: viewer.user.id,
          deletedAt: null,
        },
      })
    : 0;

  // Premier message libre du recruteur (≤ 1 = message initial de sollicitation / candidature)
  const warnings: Array<"CONTACT_INFO_DETECTED"> = [];
  if (isRecruiter && existingRecruiterMessages <= 1 && detectsContactInfo(body)) {
    warnings.push("CONTACT_INFO_DETECTED");
  }

  const message = await prisma.$transaction(async (tx) => {
    const created = await tx.message.create({
      data: {
        conversationId,
        senderId: viewer.user.id,
        body,
      },
    });
    await tx.conversation.update({
      where: { id: conversationId },
      data: { updatedAt: new Date() },
    });
    return created;
  });

  // Notification regroupée : une par conversation tant que non lue
  const recipients = conv.participants.filter((p) => p.userId !== viewer.user.id);
  for (const recipient of recipients) {
    const unreadNotif = await prisma.notification.findFirst({
      where: {
        userId: recipient.userId,
        type: "NEW_MESSAGE",
        readAt: null,
        data: { path: ["conversationId"], equals: conversationId },
      },
    });
    if (unreadNotif) continue;

    await notify(
      recipient.userId,
      "NEW_MESSAGE",
      {
        title: "Nouveau message",
        body: body.length > 80 ? `${body.slice(0, 79)}…` : body,
        data: {
          deepLink: deepLinkMessages(conversationId),
          conversationId,
        },
      },
      { skipEmail: true }, // e-mail digest 1 h → job W08
    );
  }

  return {
    message: {
      id: message.id,
      conversationId: message.conversationId,
      senderId: message.senderId,
      body: message.body,
      createdAt: message.createdAt.toISOString(),
      isMine: true,
    },
    warnings: warnings.length > 0 ? warnings : undefined,
  };
}

export async function markConversationRead(viewer: Viewer, conversationId: string) {
  await requireParticipant(viewer, conversationId);
  await prisma.conversationParticipant.update({
    where: {
      conversationId_userId: {
        conversationId,
        userId: viewer.user.id,
      },
    },
    data: { lastReadAt: new Date() },
  });

  // Marquer les notifs NEW_MESSAGE de cette conversation comme lues
  await prisma.notification.updateMany({
    where: {
      userId: viewer.user.id,
      type: "NEW_MESSAGE",
      readAt: null,
      data: { path: ["conversationId"], equals: conversationId },
    },
    data: { readAt: new Date() },
  });

  return { conversationId, read: true as const };
}

export async function openConversationFromApplication(viewer: Viewer, applicationId: string) {
  const organizationId = requireOrganizationId(viewer);
  const app = await prisma.application.findFirst({
    where: { id: applicationId, offer: { organizationId } },
    include: {
      candidate: { select: { userId: true, firstName: true, lastName: true } },
      conversation: true,
      offer: { select: { title: true } },
    },
  });
  if (!app) throw new NotFoundError("Candidature introuvable.");

  if (app.conversation) {
    return { conversationId: app.conversation.id, created: false };
  }

  const entitlements = await getEntitlements(viewer);
  const participantIds = new Set<string>([viewer.user.id, app.candidate.userId]);
  if ((entitlements.quotas.TEAM_MEMBERS_MAX?.limit ?? 1) > 1) {
    const members = await prisma.organizationMember.findMany({
      where: { organizationId },
      select: { userId: true },
    });
    for (const m of members) participantIds.add(m.userId);
  }

  const conversation = await prisma.conversation.create({
    data: {
      applicationId: app.id,
      participants: {
        create: [...participantIds].map((userId) => ({ userId })),
      },
      messages: {
        create: {
          senderId: viewer.user.id,
          body: `Bonjour ${app.candidate.firstName}, concernant votre candidature pour « ${app.offer.title} ».`,
        },
      },
    },
  });

  await notify(app.candidate.userId, "NEW_MESSAGE", {
    title: "Nouveau message",
    body: `Un recruteur vous a contacté au sujet de « ${app.offer.title} ».`,
    data: {
      deepLink: deepLinkMessages(conversation.id),
      conversationId: conversation.id,
      applicationId: app.id,
    },
  });

  return { conversationId: conversation.id, created: true };
}

/** Job W08 : e-mail récap messages non lus après 1 h. */
export async function notifyUnreadMessagesDigest(): Promise<number> {
  // Stub logique — déclenchement cron W08
  return 0;
}
