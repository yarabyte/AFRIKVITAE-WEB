import { okUpdatedCountSchema } from "@/schemas/common";
import { UnauthenticatedError } from "@/server/http/errors";
import { defineRoute } from "@/server/http/handler";
import { markAllNotificationsRead } from "@/server/services/notifications";

export const POST = defineRoute(
  {
    method: "post",
    path: "/notifications/read-all",
    auth: true,
    response: okUpdatedCountSchema,
    rateLimit: "default",
    openapi: {
      operationId: "markAllNotificationsRead",
      tag: "common",
      summary: "Marquer toutes les notifications comme lues",
    },
  },
  async ({ viewer }) => {
    if (!viewer) throw new UnauthenticatedError();
    return markAllNotificationsRead(viewer);
  },
);
