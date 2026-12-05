import { randomBytes, randomUUID } from "node:crypto";

import { hashPassword } from "better-auth/crypto";
import type { z } from "zod";

import type { inviteTeamBodySchema, teamListResponseSchema } from "@/schemas/recruiter";
import type { Viewer } from "@/server/auth/viewer";
import { prisma } from "@/server/db";
import {
  ConflictError,
  ForbiddenError,
  NotFoundError,
  PlanRequiredError,
  QuotaExceededError,
} from "@/server/http/errors";
import { notify } from "@/server/notifications/dispatch";
import { getEntitlements } from "@/server/policies/entitlements";
import { requireOrganizationId } from "@/server/services/recruiter-helpers";

type InviteBody = z.infer<typeof inviteTeamBodySchema>;
type TeamListResponse = z.infer<typeof teamListResponseSchema>;

async function assertOwner(viewer: Viewer, organizationId: string) {
  const membership = await prisma.organizationMember.findUnique({
    where: {
      organizationId_userId: { organizationId, userId: viewer.user.id },
    },
  });
  if (!membership || membership.role !== "OWNER") {
    throw new ForbiddenError("Seul le propriétaire peut gérer l'équipe.");
  }
}

export async function listTeam(viewer: Viewer): Promise<TeamListResponse> {
  const organizationId = requireOrganizationId(viewer);
  const members = await prisma.organizationMember.findMany({
    where: { organizationId },
    include: { user: { select: { id: true, email: true, name: true } } },
    orderBy: { createdAt: "asc" },
  });

  return {
    items: members.map((m) => ({
      userId: m.user.id,
      email: m.user.email,
      name: m.user.name,
      role: m.role,
      createdAt: m.createdAt.toISOString(),
    })),
  };
}

export async function inviteTeamMember(viewer: Viewer, body: InviteBody) {
  const organizationId = requireOrganizationId(viewer);
  await assertOwner(viewer, organizationId);

  const entitlements = await getEntitlements(viewer);
  const teamQuota = entitlements.quotas.TEAM_MEMBERS_MAX;

  // Découverte / PME : 1 membre (le owner) — invitation = plan Pro
  if (!teamQuota || teamQuota.limit === 1) {
    throw new PlanRequiredError("L'ajout de membres d'équipe nécessite la formule Recruteur Pro.", {
      feature: "TEAM_MEMBERS_MAX",
    });
  }
  if (teamQuota.limit >= 0 && teamQuota.used >= teamQuota.limit) {
    throw new QuotaExceededError(undefined, {
      quotaKey: "TEAM_MEMBERS_MAX",
      limit: teamQuota.limit,
      used: teamQuota.used,
    });
  }

  const email = body.email.trim().toLowerCase();
  let user = await prisma.user.findUnique({ where: { email } });

  if (user) {
    if (user.role && user.role !== "RECRUITER") {
      throw new ConflictError("Cet e-mail est déjà associé à un autre type de compte.");
    }
    const existing = await prisma.organizationMember.findUnique({
      where: {
        organizationId_userId: { organizationId, userId: user.id },
      },
    });
    if (existing) {
      throw new ConflictError("Ce membre fait déjà partie de l'organisation.");
    }
    const other = await prisma.organizationMember.findFirst({
      where: { userId: user.id },
    });
    if (other) {
      throw new ConflictError("Ce recruteur appartient déjà à une autre organisation.");
    }
  } else {
    const userId = randomUUID();
    const tempPassword = randomBytes(24).toString("base64url");
    const passwordHash = await hashPassword(tempPassword);
    user = await prisma.user.create({
      data: {
        id: userId,
        email,
        name: body.name?.trim() || email.split("@")[0] || "Recruteur",
        emailVerified: false,
        role: "RECRUITER",
        status: "ACTIVE",
        locale: "fr",
        accounts: {
          create: {
            id: randomUUID(),
            accountId: userId,
            providerId: "credential",
            password: passwordHash,
          },
        },
      },
    });
  }

  const member = await prisma.organizationMember.create({
    data: {
      organizationId,
      userId: user.id,
      role: "MEMBER",
    },
  });

  await notify(user.id, "SIGNUP_CONFIRMED", {
    title: "Invitation à rejoindre une organisation",
    body: `${viewer.user.name} vous a invité à rejoindre son équipe sur AFRIKVITAE.`,
    data: { organizationId, invitedBy: viewer.user.id },
  });

  return {
    userId: user.id,
    email: user.email,
    name: user.name,
    role: member.role,
    createdAt: member.createdAt.toISOString(),
  };
}

export async function removeTeamMember(viewer: Viewer, userId: string) {
  const organizationId = requireOrganizationId(viewer);
  await assertOwner(viewer, organizationId);

  if (userId === viewer.user.id) {
    throw new ForbiddenError("Vous ne pouvez pas retirer votre propre compte.");
  }

  const member = await prisma.organizationMember.findUnique({
    where: {
      organizationId_userId: { organizationId, userId },
    },
  });
  if (!member) {
    throw new NotFoundError("Membre introuvable.");
  }
  if (member.role === "OWNER") {
    throw new ForbiddenError("Impossible de retirer le propriétaire.");
  }

  await prisma.organizationMember.delete({ where: { id: member.id } });
  return { deleted: true as const };
}
