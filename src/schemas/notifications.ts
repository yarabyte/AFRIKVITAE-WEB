import { z } from "zod";

import { paginationQuerySchema, paginated } from "@/server/http/pagination";

export const pushTokenBodySchema = z.object({
  token: z.string().min(10),
  platform: z.enum(["IOS", "ANDROID"]),
  deviceName: z.string().max(120).optional(),
});

export const pushTokenResponseSchema = z.object({
  id: z.string(),
  token: z.string(),
  platform: z.enum(["IOS", "ANDROID"]),
  deviceName: z.string().nullable(),
});

export const pushTokenParamsSchema = z.object({
  token: z.string().min(10),
});

export const notificationCategorySchema = z.enum([
  "account",
  "profile",
  "contact",
  "messaging",
  "applications",
  "offers",
  "billing",
  "security",
]);

export const notificationPreferencesResponseSchema = z.object({
  items: z.array(
    z.object({
      category: notificationCategorySchema,
      push: z.boolean(),
      email: z.boolean(),
      locked: z.boolean(),
    }),
  ),
});

export const notificationPreferencesPatchSchema = z.object({
  items: z
    .array(
      z.object({
        category: notificationCategorySchema,
        push: z.boolean().optional(),
        email: z.boolean().optional(),
      }),
    )
    .min(1),
});

export const notificationsQuerySchema = paginationQuerySchema;

export const notificationItemSchema = z.object({
  id: z.string(),
  type: z.string(),
  title: z.string(),
  body: z.string(),
  data: z.unknown().nullable(),
  readAt: z.string().nullable(),
  createdAt: z.string(),
});

export const notificationsListResponseSchema = paginated(notificationItemSchema).extend({
  unreadCount: z.number().int().nonnegative(),
});

export const notificationIdParamsSchema = z.object({
  id: z.string().min(1),
});
