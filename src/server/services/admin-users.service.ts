import type { Prisma, UserRole, UserStatus } from "@/generated/prisma/client";

import { toCsv } from "@/lib/csv";
import { buildAdminOffsetPage, type AdminCsvExport } from "@/schemas/admin-common";
import type {
  AdminUserDetail,
  AdminUsersListQuery,
  AdminUsersListResponse,
} from "@/schemas/admin-users";
import { auth } from "@/server/auth";
import type { Viewer } from "@/server/auth/viewer";
import { prisma } from "@/server/db";
import {
  ConflictError,
  ForbiddenError,
  NotFoundError,
  ValidationError,
} from "@/server/http/errors";
import { notify } from "@/server/notifications/dispatch";
import { sendMail } from "@/server/notifications/mailer";
import NotificationGenericEmail from "@/emails/notification-generic";
import { audit } from "@/server/services/audit";
import { assertModeratorPlus, assertSuperAdmin } from "@/server/services/admin-guards";
import { afterCandidateMutation } from "@/server/services/candidate-helpers";

type AuditCtx = { request?: Request; requestId?: string };

function parseDayStart(date: string): Date {
  return new Date(`${date}T00:00:00.000Z`);
}

function parseDayEnd(date: string): Date {
  return new Date(`${date}T23:59:59.999Z`);
}

function buildUserWhere(query: AdminUsersListQuery): Prisma.UserWhereInput {
  const where: Prisma.UserWhereInput = {};
  if (query.role) where.role = query.role;
  if (query.status) where.status = query.status;
  if (query.createdFrom || query.createdTo) {
    where.createdAt = {
      ...(query.createdFrom ? { gte: parseDayStart(query.createdFrom) } : {}),
      ...(query.createdTo ? { lte: parseDayEnd(query.createdTo) } : {}),
    };
  }
  if (query.q) {
    where.OR = [
      { email: { contains: query.q, mode: "insensitive" } },
      { name: { contains: query.q, mode: "insensitive" } },
    ];
  }
  return where;
}

function userOrderBy(
  sort: AdminUsersListQuery["sort"],
  order: "asc" | "desc",
): Prisma.UserOrderByWithRelationInput {
  switch (sort) {
    case "email":
      return { email: order };
    case "name":
      return { name: order };
    case "lastSeenAt":
      return { lastSeenAt: order };
    default:
      return { createdAt: order };
  }
}

async function getCandidateProfileId(userId: string): Promise<string | null> {
  const p = await prisma.candidateProfile.findUnique({
    where: { userId },
    select: { id: true },
  });
  return p?.id ?? null;
}

export async function listAdminUsers(
  viewer: Viewer,
  query: AdminUsersListQuery,
): Promise<AdminUsersListResponse> {
  assertModeratorPlus(viewer);
  const where = buildUserWhere(query);
  const skip = (query.page - 1) * query.limit;

  const [total, rows] = await Promise.all([
    prisma.user.count({ where }),
    prisma.user.findMany({
      where,
      orderBy: userOrderBy(query.sort, query.order),
      skip,
      take: query.limit,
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
    }),
  ]);

  return buildAdminOffsetPage(
    rows.map((u) => ({
      id: u.id,
      name: u.name,
      email: u.email,
      role: u.role,
      status: u.status,
      emailVerified: u.emailVerified,
      createdAt: u.createdAt.toISOString(),
      lastSeenAt: u.lastSeenAt?.toISOString() ?? null,
    })),
    total,
    query.page,
    query.limit,
  );
}

export async function getAdminUser(viewer: Viewer, userId: string): Promise<AdminUserDetail> {
  assertModeratorPlus(viewer);

  const user = await prisma.user.findUnique({
    where: { id: userId },
    include: {
      candidateProfile: { select: { id: true } },
      organizationMemberships: {
        include: { organization: { select: { id: true, name: true } } },
      },
      sessions: {
        orderBy: { createdAt: "desc" },
        take: 20,
        select: {
          id: true,
          expiresAt: true,
          ipAddress: true,
          userAgent: true,
          createdAt: true,
        },
      },
      notifications: {
        orderBy: { createdAt: "desc" },
        take: 20,
        select: {
          id: true,
          type: true,
          title: true,
          body: true,
          createdAt: true,
          readAt: true,
        },
      },
    },
  });

  if (!user) throw new NotFoundError("Utilisateur introuvable.");

  const auditLogs = await prisma.auditLog.findMany({
    where: {
      OR: [{ actorId: userId }, { entityType: "User", entityId: userId }],
    },
    orderBy: { createdAt: "desc" },
    take: 30,
    select: {
      id: true,
      action: true,
      entityType: true,
      entityId: true,
      createdAt: true,
      actorId: true,
    },
  });

  return {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
    status: user.status,
    emailVerified: user.emailVerified,
    locale: user.locale,
    createdAt: user.createdAt.toISOString(),
    updatedAt: user.updatedAt.toISOString(),
    lastSeenAt: user.lastSeenAt?.toISOString() ?? null,
    deletedAt: user.deletedAt?.toISOString() ?? null,
    candidateProfileId: user.candidateProfile?.id ?? null,
    organizationMemberships: user.organizationMemberships.map((m) => ({
      organizationId: m.organization.id,
      organizationName: m.organization.name,
      role: m.role,
    })),
    sessions: user.sessions.map((s) => ({
      id: s.id,
      expiresAt: s.expiresAt.toISOString(),
      ipAddress: s.ipAddress ?? null,
      userAgent: s.userAgent ?? null,
      createdAt: s.createdAt.toISOString(),
    })),
    notifications: user.notifications.map((n) => ({
      id: n.id,
      type: n.type,
      title: n.title,
      body: n.body,
      createdAt: n.createdAt.toISOString(),
      readAt: n.readAt?.toISOString() ?? null,
    })),
    auditLogs: auditLogs.map((a) => ({
      id: a.id,
      action: a.action,
      entityType: a.entityType,
      entityId: a.entityId,
      createdAt: a.createdAt.toISOString(),
      actorId: a.actorId,
    })),
  };
}

export async function exportAdminUsersCsv(
  viewer: Viewer,
  query: AdminUsersListQuery,
  ctx: AuditCtx = {},
): Promise<AdminCsvExport> {
  assertModeratorPlus(viewer);
  const where = buildUserWhere(query);
  const rows = await prisma.user.findMany({
    where,
    orderBy: userOrderBy(query.sort, query.order),
    take: 10_000,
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

  const csv = toCsv(
    ["id", "name", "email", "role", "status", "emailVerified", "createdAt", "lastSeenAt"],
    rows.map((u) => [
      u.id,
      u.name,
      u.email,
      u.role,
      u.status,
      u.emailVerified,
      u.createdAt.toISOString(),
      u.lastSeenAt?.toISOString() ?? "",
    ]),
  );

  await audit(
    { viewer, request: ctx.request, requestId: ctx.requestId },
    "USERS_EXPORTED",
    { type: "User" },
    { count: rows.length },
  );

  const stamp = new Date().toISOString().slice(0, 10);
  return { csv, fileName: `utilisateurs-${stamp}.csv` };
}

export async function suspendUser(
  viewer: Viewer,
  userId: string,
  reason: string,
  ctx: AuditCtx = {},
) {
  assertModeratorPlus(viewer);
  if (userId === viewer.user.id) {
    throw new ForbiddenError("Vous ne pouvez pas suspendre votre propre compte.");
  }

  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user) throw new NotFoundError("Utilisateur introuvable.");
  if (user.status === "DELETED") {
    throw new ConflictError("Ce compte est déjà supprimé.");
  }
  if (user.status === "SUSPENDED") {
    throw new ConflictError("Ce compte est déjà suspendu.");
  }

  const profileId = await getCandidateProfileId(userId);

  await prisma.$transaction(async (tx) => {
    await tx.user.update({
      where: { id: userId },
      data: { status: "SUSPENDED" satisfies UserStatus },
    });
    if (profileId) {
      await tx.candidateProfile.update({
        where: { id: profileId },
        data: { isActive: false, isSearchable: false },
      });
    }
    await tx.session.deleteMany({ where: { userId } });
  });

  if (profileId) {
    await afterCandidateMutation(profileId, userId, { significant: false });
  }

  await audit(
    { viewer, request: ctx.request, requestId: ctx.requestId },
    "USER_SUSPENDED",
    { type: "User", id: userId },
    { reason },
  );

  await notify(userId, "SECURITY_ALERT", {
    title: "Compte suspendu",
    body: `Votre compte a été suspendu. Motif : ${reason}`,
    data: { reason },
  });

  return { status: "SUSPENDED" as const };
}

export async function reactivateUser(
  viewer: Viewer,
  userId: string,
  reason: string,
  ctx: AuditCtx = {},
) {
  assertModeratorPlus(viewer);

  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user) throw new NotFoundError("Utilisateur introuvable.");
  if (user.status === "DELETED") {
    throw new ConflictError("Un compte supprimé ne peut pas être réactivé.");
  }
  if (user.status === "ACTIVE") {
    throw new ConflictError("Ce compte est déjà actif.");
  }

  const profileId = await getCandidateProfileId(userId);

  await prisma.user.update({
    where: { id: userId },
    data: { status: "ACTIVE" },
  });

  if (profileId) {
    await prisma.candidateProfile.update({
      where: { id: profileId },
      data: { isActive: true, isSearchable: true },
    });
    await afterCandidateMutation(profileId, userId, { significant: false });
  }

  await audit(
    { viewer, request: ctx.request, requestId: ctx.requestId },
    "USER_REACTIVATED",
    { type: "User", id: userId },
    { reason },
  );

  await notify(userId, "PROFILE_STATUS_CHANGED", {
    title: "Compte réactivé",
    body: `Votre compte a été réactivé. Motif : ${reason}`,
    data: { reason },
  });

  return { status: "ACTIVE" as const };
}

export async function forceVerifyEmail(viewer: Viewer, userId: string, ctx: AuditCtx = {}) {
  assertModeratorPlus(viewer);
  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user) throw new NotFoundError("Utilisateur introuvable.");
  if (user.emailVerified) {
    throw new ConflictError("L'e-mail est déjà vérifié.");
  }

  await prisma.user.update({
    where: { id: userId },
    data: { emailVerified: true },
  });

  await audit(
    { viewer, request: ctx.request, requestId: ctx.requestId },
    "USER_EMAIL_FORCE_VERIFIED",
    { type: "User", id: userId },
  );

  await notify(userId, "SECURITY_ALERT", {
    title: "E-mail vérifié",
    body: "Un administrateur a confirmé la vérification de votre adresse e-mail.",
  });

  return { emailVerified: true as const };
}

export async function triggerPasswordReset(viewer: Viewer, userId: string, ctx: AuditCtx = {}) {
  assertModeratorPlus(viewer);
  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user) throw new NotFoundError("Utilisateur introuvable.");
  if (user.status === "DELETED") {
    throw new ConflictError("Compte supprimé.");
  }

  await auth.api.requestPasswordResetEmailOTP({
    body: { email: user.email },
  });

  await audit(
    { viewer, request: ctx.request, requestId: ctx.requestId },
    "USER_PASSWORD_RESET_TRIGGERED",
    { type: "User", id: userId },
  );

  return { sent: true as const };
}

export async function revokeUserSessions(viewer: Viewer, userId: string, ctx: AuditCtx = {}) {
  assertModeratorPlus(viewer);
  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user) throw new NotFoundError("Utilisateur introuvable.");

  const result = await prisma.session.deleteMany({ where: { userId } });

  await audit(
    { viewer, request: ctx.request, requestId: ctx.requestId },
    "USER_SESSIONS_REVOKED",
    { type: "User", id: userId },
    { count: result.count },
  );

  if (userId !== viewer.user.id) {
    await notify(userId, "SECURITY_ALERT", {
      title: "Sessions révoquées",
      body: "Toutes vos sessions ont été déconnectées par un administrateur.",
    });
  }

  return { revoked: result.count };
}

export async function changeUserRole(
  viewer: Viewer,
  userId: string,
  role: UserRole,
  ctx: AuditCtx = {},
) {
  assertSuperAdmin(viewer);
  if (userId === viewer.user.id) {
    throw new ForbiddenError("Vous ne pouvez pas modifier votre propre rôle.");
  }

  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user) throw new NotFoundError("Utilisateur introuvable.");
  if (user.status === "DELETED") {
    throw new ConflictError("Compte supprimé.");
  }

  const previousRole = user.role;
  await prisma.user.update({
    where: { id: userId },
    data: { role },
  });

  await audit(
    { viewer, request: ctx.request, requestId: ctx.requestId },
    "USER_ROLE_CHANGED",
    { type: "User", id: userId },
    { previousRole, role },
  );

  await notify(userId, "SECURITY_ALERT", {
    title: "Rôle modifié",
    body: `Votre rôle sur AFRIKVITAE est désormais : ${role}.`,
    data: { role },
  });

  return { role };
}

export async function adminDeleteUser(
  viewer: Viewer,
  userId: string,
  reason: string,
  ctx: AuditCtx = {},
) {
  assertModeratorPlus(viewer);
  if (userId === viewer.user.id) {
    throw new ForbiddenError("Vous ne pouvez pas supprimer votre propre compte.");
  }
  if (!reason.trim()) {
    throw new ValidationError("Motif requis.", { reason: ["Motif requis."] });
  }

  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user) throw new NotFoundError("Utilisateur introuvable.");
  if (user.status === "DELETED") {
    throw new ConflictError("Ce compte est déjà supprimé.");
  }

  const profileId = await getCandidateProfileId(userId);

  await prisma.$transaction(async (tx) => {
    await tx.user.update({
      where: { id: userId },
      data: { status: "DELETED", deletedAt: new Date() },
    });
    if (profileId) {
      await tx.candidateProfile.update({
        where: { id: profileId },
        data: {
          isActive: false,
          isSearchable: false,
          moderationStatus: "REJECTED",
        },
      });
      await tx.$executeRaw`
        UPDATE "CandidateProfile"
        SET "searchDocument" = NULL
        WHERE id = ${profileId}
      `;
    }
    await tx.session.deleteMany({ where: { userId } });
    await tx.pushToken.deleteMany({ where: { userId } });
  });

  await audit(
    { viewer, request: ctx.request, requestId: ctx.requestId },
    "ACCOUNT_DELETED",
    { type: "User", id: userId },
    { reason, byAdmin: true },
  );

  await sendMail({
    to: user.email,
    subject: "Votre compte AFRIKVITAE a été supprimé",
    react: NotificationGenericEmail({
      title: "Compte supprimé",
      body: `Bonjour ${user.name}, votre compte AFRIKVITAE a été supprimé par un administrateur. Motif : ${reason}. Vos données personnelles seront effacées définitivement selon notre politique de conservation.`,
    }),
  }).catch(() => undefined);

  return { status: "DELETED" as const };
}
