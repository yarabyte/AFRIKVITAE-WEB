import { paymentsListSchema, paymentsQuerySchema } from "@/schemas/billing";
import { UnauthenticatedError } from "@/server/http/errors";
import { defineRoute } from "@/server/http/handler";
import { listPayments } from "@/server/services/billing-payments.service";

export const GET = defineRoute(
  {
    method: "get",
    path: "/billing/payments",
    auth: true,
    roles: ["CANDIDATE", "RECRUITER"],
    query: paymentsQuerySchema,
    response: paymentsListSchema,
    rateLimit: "default",
    openapi: {
      operationId: "listBillingPayments",
      tag: "billing",
      summary: "Historique des paiements et factures",
    },
  },
  async ({ viewer, query }) => {
    if (!viewer) throw new UnauthenticatedError();
    return listPayments(viewer, query);
  },
);
