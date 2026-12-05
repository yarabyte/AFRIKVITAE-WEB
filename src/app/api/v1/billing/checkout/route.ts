import { checkoutBodySchema, checkoutResponseSchema } from "@/schemas/billing";
import { UnauthenticatedError } from "@/server/http/errors";
import { defineRoute } from "@/server/http/handler";
import { checkout } from "@/server/services/billing-checkout.service";

export const POST = defineRoute(
  {
    method: "post",
    path: "/billing/checkout",
    auth: true,
    roles: ["CANDIDATE", "RECRUITER"],
    body: checkoutBodySchema,
    response: checkoutResponseSchema,
    rateLimit: "checkout",
    successStatus: 201,
    openapi: {
      operationId: "billingCheckout",
      tag: "billing",
      summary: "Initialiser un paiement d'abonnement ou de publication unitaire",
    },
  },
  async ({ viewer, body, request }) => {
    if (!viewer) throw new UnauthenticatedError();
    return checkout(viewer, body, request);
  },
);
