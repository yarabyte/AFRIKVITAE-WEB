import { accountActionResponseSchema } from "@/schemas/candidate";
import { UnauthenticatedError } from "@/server/http/errors";
import { defineRoute } from "@/server/http/handler";
import { deactivateAccount } from "@/server/services/account.service";

export const POST = defineRoute(
  {
    method: "post",
    path: "/account/deactivate",
    auth: true,
    response: accountActionResponseSchema,
    rateLimit: "default",
    openapi: {
      operationId: "deactivateAccount",
      tag: "account",
      summary: "Désactiver le profil (sessions conservées)",
    },
  },
  async ({ viewer, request, requestId }) => {
    if (!viewer) throw new UnauthenticatedError();
    return deactivateAccount(viewer, { request, requestId });
  },
);
