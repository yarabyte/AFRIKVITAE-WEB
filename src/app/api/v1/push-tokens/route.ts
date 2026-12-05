import { pushTokenBodySchema, pushTokenResponseSchema } from "@/schemas/notifications";
import { UnauthenticatedError } from "@/server/http/errors";
import { defineRoute } from "@/server/http/handler";
import { registerPushToken } from "@/server/services/notifications";

export const POST = defineRoute(
  {
    method: "post",
    path: "/push-tokens",
    auth: true,
    body: pushTokenBodySchema,
    response: pushTokenResponseSchema,
    rateLimit: "default",
    openapi: {
      operationId: "registerPushToken",
      tag: "common",
      summary: "Enregistrer un jeton push Expo",
    },
  },
  async ({ viewer, body }) => {
    if (!viewer) throw new UnauthenticatedError();
    return registerPushToken(viewer, body);
  },
);
