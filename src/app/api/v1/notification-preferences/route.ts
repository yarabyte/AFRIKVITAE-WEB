import {
  notificationPreferencesPatchSchema,
  notificationPreferencesResponseSchema,
} from "@/schemas/notifications";
import { UnauthenticatedError } from "@/server/http/errors";
import { defineRoute } from "@/server/http/handler";
import {
  listNotificationPreferences,
  updateNotificationPreferences,
} from "@/server/services/notifications";

export const GET = defineRoute(
  {
    method: "get",
    path: "/notification-preferences",
    auth: true,
    response: notificationPreferencesResponseSchema,
    rateLimit: "default",
    openapi: {
      operationId: "getNotificationPreferences",
      tag: "common",
      summary: "Préférences de notification",
    },
  },
  async ({ viewer }) => {
    if (!viewer) throw new UnauthenticatedError();
    return listNotificationPreferences(viewer);
  },
);

export const PATCH = defineRoute(
  {
    method: "patch",
    path: "/notification-preferences",
    auth: true,
    body: notificationPreferencesPatchSchema,
    response: notificationPreferencesResponseSchema,
    rateLimit: "default",
    openapi: {
      operationId: "updateNotificationPreferences",
      tag: "common",
      summary: "Mettre à jour les préférences de notification",
    },
  },
  async ({ viewer, body }) => {
    if (!viewer) throw new UnauthenticatedError();
    return updateNotificationPreferences(viewer, body.items);
  },
);
