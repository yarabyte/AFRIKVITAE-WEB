import { notificationsListResponseSchema, notificationsQuerySchema } from "@/schemas/notifications";
import { UnauthenticatedError } from "@/server/http/errors";
import { defineRoute } from "@/server/http/handler";
import { listNotifications } from "@/server/services/notifications";

export const GET = defineRoute(
  {
    method: "get",
    path: "/notifications",
    auth: true,
    query: notificationsQuerySchema,
    response: notificationsListResponseSchema,
    rateLimit: "default",
    openapi: {
      operationId: "listNotifications",
      tag: "common",
      summary: "Liste des notifications",
    },
  },
  async ({ viewer, query }) => {
    if (!viewer) throw new UnauthenticatedError();
    return listNotifications(viewer, {
      cursor: query.cursor,
      limit: query.limit,
    });
  },
);
