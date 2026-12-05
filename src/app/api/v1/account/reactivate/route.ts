import { accountActionResponseSchema } from "@/schemas/candidate";
import { UnauthenticatedError } from "@/server/http/errors";
import { defineRoute } from "@/server/http/handler";
import { reactivateAccount } from "@/server/services/account.service";

export const POST = defineRoute(
  {
    method: "post",
    path: "/account/reactivate",
    auth: true,
    response: accountActionResponseSchema,
    rateLimit: "default",
    openapi: {
      operationId: "reactivateAccount",
      tag: "account",
      summary: "Réactiver le profil dans l'annuaire",
    },
  },
  async ({ viewer, request, requestId }) => {
    if (!viewer) throw new UnauthenticatedError();
    return reactivateAccount(viewer, { request, requestId });
  },
);
