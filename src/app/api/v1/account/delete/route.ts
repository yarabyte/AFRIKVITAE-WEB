import { accountActionResponseSchema, accountDeleteBodySchema } from "@/schemas/candidate";
import { UnauthenticatedError } from "@/server/http/errors";
import { defineRoute } from "@/server/http/handler";
import { deleteAccount } from "@/server/services/account.service";

export const POST = defineRoute(
  {
    method: "post",
    path: "/account/delete",
    auth: true,
    body: accountDeleteBodySchema,
    response: accountActionResponseSchema,
    rateLimit: "checkout",
    openapi: {
      operationId: "deleteAccount",
      tag: "account",
      summary: "Supprimer le compte (soft delete, confirmation mot de passe ou OTP)",
    },
  },
  async ({ viewer, body, request, requestId }) => {
    if (!viewer) throw new UnauthenticatedError();
    return deleteAccount(viewer, body, { request, requestId });
  },
);
