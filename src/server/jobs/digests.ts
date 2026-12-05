import { deepLinkMessages, deepLinkOffers } from "@/lib/deep-link";
import { prisma } from "@/server/db";
import { notify } from "@/server/notifications/dispatch";

/**
 * Récap messages non lus (> 1 h) + digest offres / candidatures.
 * `mode`: daily (7h Douala) | weekly (lundi).
 */
export async function sendDigests(
  mode: "daily" | "weekly" = "daily",
  now = new Date(),
): Promise<{ messages: number; applications: number }> {
  let messages = 0;
  let applications = 0;

  const oneHourAgo = new Date(now.getTime() - 60 * 60_000);

  // Messages non lus : participants avec lastReadAt < dernier message d'autrui > 1h
  const participations = await prisma.conversationParticipant.findMany({
    where: {
      conversation: {
        updatedAt: { lt: oneHourAgo },
        messages: { some: { deletedAt: null } },
      },
    },
    include: {
      conversation: {
        include: {
          messages: {
            where: { deletedAt: null },
            orderBy: { createdAt: "desc" },
            take: 1,
          },
        },
      },
    },
    take: 200,
  });

  for (const p of participations) {
    const last = p.conversation.messages[0];
    if (!last || last.senderId === p.userId) continue;
    if (last.createdAt > oneHourAgo) continue;
    if (p.lastReadAt && p.lastReadAt >= last.createdAt) continue;

    const already = await prisma.notification.findFirst({
      where: {
        userId: p.userId,
        type: "NEW_MESSAGE",
        createdAt: { gte: oneHourAgo },
        data: { path: ["conversationId"], equals: p.conversationId },
        emailSentAt: { not: null },
      },
    });
    if (already) continue;

    await notify(
      p.userId,
      "NEW_MESSAGE",
      {
        title: "Messages non lus",
        body: "Vous avez des messages en attente dans AFRIKVITAE.",
        data: {
          deepLink: deepLinkMessages(p.conversationId),
          conversationId: p.conversationId,
          digest: true,
        },
      },
      { skipPush: true },
    );
    messages += 1;
  }

  if (mode === "daily") {
    // Recruteurs : récap candidatures du jour (NEW_APPLICATION déjà push ; digest e-mail skippé ici)
    applications = 0;
  }

  if (mode === "weekly") {
    // Placeholder : offres compatibles regroupées — les COMPATIBLE_OFFER digest sont gérés à la publication
    void deepLinkOffers;
  }

  return { messages, applications };
}
