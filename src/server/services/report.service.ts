import type { z } from "zod";

import { deepLinkReports } from "@/lib/deep-link";
import type { createReportBodySchema } from "@/schemas/messaging";
import type { Viewer } from "@/server/auth/viewer";
import { prisma } from "@/server/db";
import { ForbiddenError, NotFoundError, ValidationError } from "@/server/http/errors";
import { notify } from "@/server/notifications/dispatch";
import { getAppSetting } from "@/server/services/settings";

type CreateBody = z.infer<typeof createReportBodySchema>;

async function assertCanReport(viewer: Viewer, body: CreateBody): Promise<void> {
  const role = viewer.role;
  if (role === "CANDIDATE") {
    if (!["ORGANIZATION", "OFFER", "MESSAGE"].includes(body.targetType)) {
      throw new ForbiddenError(
        "Vous ne pouvez signaler qu'une organisation, une offre ou un message.",
      );
    }
  } else if (role === "RECRUITER") {
    if (body.targetType !== "CANDIDATE") {
      throw new ForbiddenError("Vous ne pouvez signaler qu'un profil candidat.");
    }
  } else {
    throw new ForbiddenError();
  }

  switch (body.targetType) {
    case "CANDIDATE": {
      const c = await prisma.candidateProfile.findUnique({ where: { id: body.targetId } });
      if (!c) throw new NotFoundError("Profil introuvable.");
      break;
    }
    case "ORGANIZATION": {
      const o = await prisma.organization.findUnique({ where: { id: body.targetId } });
      if (!o) throw new NotFoundError("Organisation introuvable.");
      break;
    }
    case "OFFER": {
      const o = await prisma.offer.findUnique({ where: { id: body.targetId } });
      if (!o) throw new NotFoundError("Offre introuvable.");
      break;
    }
    case "MESSAGE": {
      const m = await prisma.message.findUnique({ where: { id: body.targetId } });
      if (!m) throw new NotFoundError("Message introuvable.");
      break;
    }
    default:
      throw new ValidationError("Type de cible invalide.");
  }
}

async function applyAutoHide(
  targetType: CreateBody["targetType"],
  targetId: string,
): Promise<boolean> {
  const threshold = await getAppSetting<number>("moderation.autoHideReportThreshold", 3);
  const openCount = await prisma.report.count({
    where: {
      targetType,
      targetId,
      status: { in: ["OPEN", "IN_REVIEW"] },
    },
  });
  if (openCount < threshold) return false;

  if (targetType === "CANDIDATE") {
    await prisma.candidateProfile.update({
      where: { id: targetId },
      data: {
        isSearchable: false,
        moderationStatus: "PENDING",
        moderationNote: "Masqué automatiquement suite à signalements",
      },
    });
    return true;
  }
  if (targetType === "OFFER") {
    await prisma.offer.update({
      where: { id: targetId },
      data: { status: "SUSPENDED" },
    });
    return true;
  }
  if (targetType === "ORGANIZATION") {
    // Visibilité org : pas de champ dédié — suspendre les offres publiées
    await prisma.offer.updateMany({
      where: { organizationId: targetId, status: "PUBLISHED" },
      data: { status: "SUSPENDED" },
    });
    return true;
  }
  return false;
}

export async function createReport(viewer: Viewer, body: CreateBody) {
  await assertCanReport(viewer, body);

  const report = await prisma.report.create({
    data: {
      reporterId: viewer.user.id,
      targetType: body.targetType,
      targetId: body.targetId,
      reason: body.reason,
      details: body.details ?? null,
      status: "OPEN",
    },
  });

  const autoHidden = await applyAutoHide(body.targetType, body.targetId);

  const moderators = await prisma.user.findMany({
    where: {
      role: { in: ["MODERATOR", "ADMIN", "SUPER_ADMIN"] },
      status: "ACTIVE",
    },
    select: { id: true },
    take: 50,
  });

  for (const mod of moderators) {
    await notify(
      mod.id,
      "SECURITY_ALERT",
      {
        title: "Nouveau signalement",
        body: `Signalement ${body.reason} sur ${body.targetType.toLowerCase()}.`,
        data: {
          deepLink: deepLinkReports(report.id),
          reportId: report.id,
          targetType: body.targetType,
          targetId: body.targetId,
          autoHidden,
        },
      },
      { skipEmail: true, skipPush: true },
    );
  }

  return {
    id: report.id,
    status: report.status,
    autoHidden,
  };
}
