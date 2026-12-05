import { meResponseSchema } from "@/schemas/me";
import { UnauthenticatedError } from "@/server/http/errors";
import { defineRoute } from "@/server/http/handler";
import { getMe } from "@/server/services/me";

export const GET = defineRoute(
  {
    method: "get",
    path: "/me",
    auth: true,
    allowUnverified: true,
    response: meResponseSchema,
    rateLimit: "default",
    openapi: {
      operationId: "getMe",
      tag: "common",
      summary: "Profil de l'utilisateur connecté",
    },
  },
  async ({ viewer }) => {
    if (!viewer) throw new UnauthenticatedError();
    return getMe(viewer);
  },
);
