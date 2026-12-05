import { okDeletedSchema } from "@/schemas/common";
import { pushTokenParamsSchema } from "@/schemas/notifications";
import { UnauthenticatedError } from "@/server/http/errors";
import { defineRoute } from "@/server/http/handler";
import { deletePushToken } from "@/server/services/notifications";

export const DELETE = defineRoute(
  {
    method: "delete",
    path: "/push-tokens/{token}",
    auth: true,
    params: pushTokenParamsSchema,
    response: okDeletedSchema,
    rateLimit: "default",
    openapi: {
      operationId: "deletePushToken",
      tag: "common",
      summary: "Supprimer un jeton push",
    },
  },
  async ({ viewer, params }) => {
    if (!viewer) throw new UnauthenticatedError();
    return deletePushToken(viewer, params.token);
  },
);
