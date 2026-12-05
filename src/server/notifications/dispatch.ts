import { Expo, type ExpoPushMessage, type ExpoPushTicket } from "expo-server-sdk";

import { env } from "@/env";
import { prisma } from "@/server/db";
import { logger } from "@/server/logger";
import { sendMail } from "@/server/notifications/mailer";
import {
  isLockedCategory,
  NOTIFICATION_MATRIX,
  type NotificationEventType,
} from "@/server/notifications/matrix";
import NotificationGenericEmail from "@/emails/notification-generic";

export type NotifyPayload = {
  title: string;
  body: string;
  data?: Record<string, unknown>;
};

const globalForExpo = globalThis as typeof globalThis & {
  __afrikvitaeExpo?: Expo;
};

function getExpo(): Expo {
  globalForExpo.__afrikvitaeExpo ??= new Expo({
    accessToken: env.EXPO_ACCESS_TOKEN,
  });
  return globalForExpo.__afrikvitaeExpo;
}

async function getPreference(userId: string, category: string) {
  const pref = await prisma.notificationPreference.findUnique({
    where: { userId_category: { userId, category } },
  });
  return pref ?? { push: true, email: true };
}

async function sendPush(
  userId: string,
  title: string,
  body: string,
  data?: Record<string, unknown>,
) {
  const tokens = await prisma.pushToken.findMany({ where: { userId } });
  if (tokens.length === 0) return;

  const expo = getExpo();
  const messages: ExpoPushMessage[] = [];
  for (const row of tokens) {
    if (!Expo.isExpoPushToken(row.token)) {
      await prisma.pushToken.delete({ where: { id: row.id } });
      continue;
    }
    messages.push({
      to: row.token,
      sound: "default",
      title,
      body,
      data: data ?? {},
    });
  }
  if (messages.length === 0) return;

  const chunks = expo.chunkPushNotifications(messages);
  const invalidTokens = new Set<string>();

  for (const chunk of chunks) {
    let tickets: ExpoPushTicket[] = [];
    try {
      tickets = await expo.sendPushNotificationsAsync(chunk);
    } catch (error) {
      logger.warn({ err: error, userId }, "push.send_failed");
      continue;
    }
    tickets.forEach((ticket, index) => {
      if (ticket.status === "error") {
        const token = chunk[index]?.to;
        if (ticket.details?.error === "DeviceNotRegistered" && typeof token === "string") {
          invalidTokens.add(token);
        }
      }
    });
  }

  if (invalidTokens.size > 0) {
    await prisma.pushToken.deleteMany({
      where: { token: { in: [...invalidTokens] } },
    });
  }
}

export type NotifyOptions = {
  /** Si true, n'envoie pas l'e-mail (ex. gabarit métier envoyé à part). */
  skipEmail?: boolean;
  /** Si true, n'envoie pas le push. */
  skipPush?: boolean;
};

export async function notify(
  userId: string,
  type: NotificationEventType,
  payload: NotifyPayload,
  options: NotifyOptions = {},
): Promise<{ id: string }> {
  const matrix = NOTIFICATION_MATRIX[type];
  const pref = await getPreference(userId, matrix.category);
  const locked = matrix.locked || isLockedCategory(matrix.category);

  const notification = await prisma.notification.create({
    data: {
      userId,
      type,
      title: payload.title,
      body: payload.body,
      data: payload.data ? (payload.data as never) : undefined,
    },
  });

  const shouldPush = !options.skipPush && matrix.push && (locked || pref.push);
  if (shouldPush) {
    try {
      await sendPush(userId, payload.title, payload.body, payload.data);
      await prisma.notification.update({
        where: { id: notification.id },
        data: { pushSentAt: new Date() },
      });
    } catch (error) {
      logger.warn({ err: error, userId, type }, "notify.push_error");
    }
  }

  const shouldEmail = !options.skipEmail && matrix.email === true && (locked || pref.email);
  if (shouldEmail) {
    try {
      const user = await prisma.user.findUnique({ where: { id: userId } });
      if (user?.email) {
        await sendMail({
          to: user.email,
          subject: payload.title,
          react: NotificationGenericEmail({
            title: payload.title,
            body: payload.body,
          }),
        });
        await prisma.notification.update({
          where: { id: notification.id },
          data: { emailSentAt: new Date() },
        });
      }
    } catch (error) {
      logger.warn({ err: error, userId, type }, "notify.email_error");
    }
  }

  return { id: notification.id };
}
