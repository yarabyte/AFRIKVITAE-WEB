import { z } from "zod";

import { invoicePdfResponseSchema } from "@/schemas/billing";
import { UnauthenticatedError } from "@/server/http/errors";
import { defineRoute } from "@/server/http/handler";
import { getInvoicePdfUrl } from "@/server/services/billing-invoice.service";

const paramsSchema = z.object({ id: z.string().min(1) });

export const GET = defineRoute(
  {
    method: "get",
    path: "/billing/invoices/{id}/pdf",
    auth: true,
    roles: ["CANDIDATE", "RECRUITER"],
    params: paramsSchema,
    response: invoicePdfResponseSchema,
    rateLimit: "default",
    openapi: {
      operationId: "getBillingInvoicePdf",
      tag: "billing",
      summary: "URL signée du PDF de facture",
    },
  },
  async ({ viewer, params }) => {
    if (!viewer) throw new UnauthenticatedError();
    return getInvoicePdfUrl(viewer, params.id);
  },
);
