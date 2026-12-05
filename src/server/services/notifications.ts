import type { Viewer } from "@/server/auth/viewer";
import { prisma } from "@/server/db";
import { ForbiddenError, NotFoundError, ValidationError } from "@/server/http/errors";
import { buildPaginatedResult } from "@/server/http/pagination";
import {
  isLockedCategory,
  NOTIFICATION_CATEGORIES,
  type NotificationCategory,
} from "@/server/notifications/matrix";

export async function registerPushToken(
  viewer: Viewer,
  input: { token: string; platform: "IOS" | "ANDROID"; deviceName?: string },
) {
  return prisma.pushToken.upsert({
    where: { token: input.token },
    create: {
      token: input.token,
      userId: viewer.user.id,
      platform: input.platform,
      deviceName: input.deviceName,
      lastUsedAt: new Date(),
    },
    update: {
      userId: viewer.user.id,
      platform: input.platform,
      deviceName: input.deviceName,
      lastUsedAt: new Date(),
    },
    select: { id: true, token: true, platform: true, deviceName: true },
  });
}

export async function deletePushToken(viewer: Viewer, token: string) {
  const existing = await prisma.pushToken.findUnique({ where: { token } });
  if (!existing || existing.userId !== viewer.user.id) {
    throw new NotFoundError("Jeton push introuvable.");
  }
  await prisma.pushToken.delete({ where: { token } });
  return { deleted: true as const };
}

export async function listNotificationPreferences(viewer: Viewer) {
  const rows = await prisma.notificationPreference.findMany({
    where: { userId: viewer.user.id },
  });
  const byCategory = new Map(rows.map((row) => [row.category, row]));

  return {
    items: NOTIFICATION_CATEGORIES.map((category) => {
      const row = byCategory.get(category);
      const locked = isLockedCategory(category);
      return {
        category,
        push: locked ? true : (row?.push ?? true),
        email: locked ? true : (row?.email ?? true),
        locked,
      };
    }),
  };
}

export async function updateNotificationPreferences(
  viewer: Viewer,
  items: Array<{ category: NotificationCategory; push?: boolean; email?: boolean }>,
) {
  for (const item of items) {
    if (isLockedCategory(item.category)) {
      throw new ValidationError(
        "Les notifications de sécurité et de facturation ne peuvent pas être désactivées.",
        { category: ["Catégorie non modifiable."] },
      );
    }
    await prisma.notificationPreference.upsert({
      where: {
        userId_category: { userId: viewer.user.id, category: item.category },
      },
      create: {
        userId: viewer.user.id,
        category: item.category,
        push: item.push ?? true,
        email: item.email ?? true,
      },
      update: {
        ...(item.push === undefined ? {} : { push: item.push }),
        ...(item.email === undefined ? {} : { email: item.email }),
      },
    });
  }
  return listNotificationPreferences(viewer);
}

export async function listNotifications(viewer: Viewer, input: { cursor?: string; limit: number }) {
  const rows = await prisma.notification.findMany({
    where: {
      userId: viewer.user.id,
      ...(input.cursor ? { id: { lt: input.cursor } } : {}),
    },
    orderBy: [{ createdAt: "desc" }, { id: "desc" }],
    take: input.limit + 1,
    select: {
      id: true,
      type: true,
      title: true,
      body: true,
      data: true,
      readAt: true,
      createdAt: true,
    },
  });

  const total = await prisma.notification.count({
    where: { userId: viewer.user.id, readAt: null },
  });

  const page = buildPaginatedResult(
    rows.map((row) => ({
      ...row,
      createdAt: row.createdAt.toISOString(),
      readAt: row.readAt?.toISOString() ?? null,
    })),
    input.limit,
  );

  return { ...page, unreadCount: total };
}

export async function markNotificationRead(viewer: Viewer, id: string) {
  const notification = await prisma.notification.findUnique({ where: { id } });
  if (!notification) throw new NotFoundError();
  if (notification.userId !== viewer.user.id) throw new ForbiddenError();

  if (!notification.readAt) {
    await prisma.notification.update({
      where: { id },
      data: { readAt: new Date() },
    });
  }
  return { id, read: true as const };
}

export async function markAllNotificationsRead(viewer: Viewer) {
  const result = await prisma.notification.updateMany({
    where: { userId: viewer.user.id, readAt: null },
    data: { readAt: new Date() },
  });
  return { updated: result.count };
}
