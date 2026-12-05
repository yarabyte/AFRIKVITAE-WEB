import { z } from "zod";

import { paymentDetailSchema } from "@/schemas/billing";
import { UnauthenticatedError } from "@/server/http/errors";
import { defineRoute } from "@/server/http/handler";
import { getPayment } from "@/server/services/billing-payments.service";

const paramsSchema = z.object({ id: z.string().min(1) });

export const GET = defineRoute(
  {
    method: "get",
    path: "/billing/payments/{id}",
    auth: true,
    roles: ["CANDIDATE", "RECRUITER"],
    params: paramsSchema,
    response: paymentDetailSchema,
    rateLimit: "default",
    openapi: {
      operationId: "getBillingPayment",
      tag: "billing",
      summary: "Statut d'un paiement (polling checkout)",
    },
  },
  async ({ viewer, params }) => {
    if (!viewer) throw new UnauthenticatedError();
    return getPayment(viewer, params.id);
  },
);
