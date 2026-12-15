import { randomBytes, randomUUID } from "node:crypto";

import { hashPassword } from "better-auth/crypto";

import type { AdminTeamListResponse } from "@/schemas/admin-team";
import { auth } from "@/server/auth";
import type { Viewer } from "@/server/auth/viewer";
import { prisma } from "@/server/db";
import { ConflictError, ForbiddenError, NotFoundError } from "@/server/http/errors";
import { notify } from "@/server/notifications/dispatch";
import { sendMail } from "@/server/notifications/mailer";
import NotificationGenericEmail from "@/emails/notification-generic";
import { assertSuperAdmin } from "@/server/services/admin-guards";
import { audit } from "@/server/services/audit";

type AuditCtx = { request?: Request; requestId?: string };

const STAFF_ROLES = ["MODERATOR", "ADMIN", "SUPER_ADMIN"] as const;

export async function listAdminTeam(viewer: Viewer): Promise<AdminTeamListResponse> {
  assertSuperAdmin(viewer);

  const rows = await prisma.user.findMany({
    where: { role: { in: [...STAFF_ROLES] } },
    orderBy: [{ role: "asc" }, { createdAt: "asc" }],
    select: {
      id: true,
      name: true,
      email: true,
      role: true,
      status: true,
      emailVerified: true,
      createdAt: true,
      lastSeenAt: true,
    },
  });

  return {
    items: rows.map((u) => ({
      id: u.id,
      name: u.name,
      email: u.email,
      role: u.role as (typeof STAFF_ROLES)[number],
      status: u.status,
      emailVerified: u.emailVerified,
      createdAt: u.createdAt.toISOString(),
      lastSeenAt: u.lastSeenAt?.toISOString() ?? null,
    })),
  };
}

export async function inviteAdmin(
  viewer: Viewer,
  input: { email: string; name?: string; role: "MODERATOR" | "ADMIN" },
  ctx: AuditCtx = {},
) {
  assertSuperAdmin(viewer);

  const email = input.email.trim().toLowerCase();
  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) {
    if (existing.role && STAFF_ROLES.includes(existing.role as (typeof STAFF_ROLES)[number])) {
      throw new ConflictError("Cet e-mail fait déjà partie de l'équipe admin.");
    }
    throw new ConflictError("Cet e-mail est déjà associé à un compte.");
  }

  const userId = randomUUID();
  const tempPassword = randomBytes(24).toString("base64url");
  const passwordHash = await hashPassword(tempPassword);
  const name = input.name?.trim() || email.split("@")[0] || "Admin";

  const user = await prisma.user.create({
    data: {
      id: userId,
      email,
      name,
      emailVerified: true,
      role: input.role,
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

  await audit(
    { viewer, request: ctx.request, requestId: ctx.requestId },
    "ADMIN_INVITED",
    { type: "User", id: user.id },
    { role: input.role, email },
  );

  await notify(user.id, "SIGNUP_CONFIRMED", {
    title: "Bienvenue dans l'équipe AFRIKVITAE",
    body: `Vous avez été invité en tant que ${input.role}. Définissez votre mot de passe via le lien reçu par e-mail.`,
    data: { role: input.role },
  });

  await sendMail({
    to: email,
    subject: "Invitation à l'administration AFRIKVITAE",
    react: NotificationGenericEmail({
      title: "Invitation administrateur",
      body: `Bonjour ${name}, vous avez été ajouté à l'équipe AFRIKVITAE en tant que ${input.role}. Un code de réinitialisation de mot de passe va vous être envoyé pour finaliser l'accès.`,
    }),
  }).catch(() => undefined);

  try {
    await auth.api.requestPasswordResetEmailOTP({ body: { email } });
  } catch {
    // OTP non bloquant si l'e-mail a échoué
  }

  return {
    userId: user.id,
    email: user.email,
    name: user.name,
    role: input.role,
  };
}

export async function changeAdminRole(
  viewer: Viewer,
  userId: string,
  role: "MODERATOR" | "ADMIN" | "SUPER_ADMIN",
  ctx: AuditCtx = {},
) {
  assertSuperAdmin(viewer);
  if (userId === viewer.user.id) {
    throw new ForbiddenError("Vous ne pouvez pas modifier votre propre rôle.");
  }

  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user) throw new NotFoundError("Membre introuvable.");
  if (!user.role || !STAFF_ROLES.includes(user.role as (typeof STAFF_ROLES)[number])) {
    throw new NotFoundError("Ce compte n'appartient pas à l'équipe admin.");
  }

  const previousRole = user.role;
  await prisma.user.update({ where: { id: userId }, data: { role } });

  await audit(
    { viewer, request: ctx.request, requestId: ctx.requestId },
    "USER_ROLE_CHANGED",
    { type: "User", id: userId },
    { previousRole, role, via: "admin-team" },
  );

  await notify(userId, "SECURITY_ALERT", {
    title: "Rôle modifié",
    body: `Votre rôle admin est désormais : ${role}.`,
    data: { role },
  });

  return { role };
}

export async function deactivateAdmin(viewer: Viewer, userId: string, ctx: AuditCtx = {}) {
  assertSuperAdmin(viewer);
  if (userId === viewer.user.id) {
    throw new ForbiddenError("Vous ne pouvez pas désactiver votre propre compte.");
  }

  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user) throw new NotFoundError("Membre introuvable.");
  if (!user.role || !STAFF_ROLES.includes(user.role as (typeof STAFF_ROLES)[number])) {
    throw new NotFoundError("Ce compte n'appartient pas à l'équipe admin.");
  }
  if (user.role === "SUPER_ADMIN") {
    const otherSupers = await prisma.user.count({
      where: {
        role: "SUPER_ADMIN",
        status: "ACTIVE",
        id: { not: userId },
      },
    });
    if (otherSupers === 0) {
      throw new ForbiddenError("Impossible de désactiver le dernier super-administrateur.");
    }
  }

  await prisma.$transaction(async (tx) => {
    await tx.user.update({
      where: { id: userId },
      data: { status: "DEACTIVATED" },
    });
    await tx.session.deleteMany({ where: { userId } });
  });

  await audit(
    { viewer, request: ctx.request, requestId: ctx.requestId },
    "ADMIN_DEACTIVATED",
    { type: "User", id: userId },
    { previousRole: user.role },
  );

  await notify(userId, "SECURITY_ALERT", {
    title: "Compte admin désactivé",
    body: "Votre accès à l'administration AFRIKVITAE a été désactivé.",
  });

  return { status: "DEACTIVATED" as const };
}
