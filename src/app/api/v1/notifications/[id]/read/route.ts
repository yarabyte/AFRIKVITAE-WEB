import { okReadSchema } from "@/schemas/common";
import { notificationIdParamsSchema } from "@/schemas/notifications";
import { UnauthenticatedError } from "@/server/http/errors";
import { defineRoute } from "@/server/http/handler";
import { markNotificationRead } from "@/server/services/notifications";

export const POST = defineRoute(
  {
    method: "post",
    path: "/notifications/{id}/read",
    auth: true,
    params: notificationIdParamsSchema,
    response: okReadSchema,
    rateLimit: "default",
    openapi: {
      operationId: "markNotificationRead",
      tag: "common",
      summary: "Marquer une notification comme lue",
    },
  },
  async ({ viewer, params }) => {
    if (!viewer) throw new UnauthenticatedError();
    return markNotificationRead(viewer, params.id);
  },
);
