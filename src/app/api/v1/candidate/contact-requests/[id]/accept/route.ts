import { z } from "zod";

import { contactActionResponseSchema } from "@/schemas/messaging";
import { UnauthenticatedError } from "@/server/http/errors";
import { defineRoute } from "@/server/http/handler";
import { acceptContactRequest } from "@/server/services/contact-request.service";

const paramsSchema = z.object({ id: z.string().min(1) });

export const POST = defineRoute(
  {
    method: "post",
    path: "/candidate/contact-requests/{id}/accept",
    auth: true,
    roles: ["CANDIDATE"],
    params: paramsSchema,
    response: contactActionResponseSchema,
    rateLimit: "default",
    openapi: {
      operationId: "acceptContactRequest",
      tag: "candidate",
      summary: "Accepter une sollicitation (ouvre la conversation)",
    },
  },
  async ({ viewer, params }) => {
    if (!viewer) throw new UnauthenticatedError();
    return acceptContactRequest(viewer, params.id);
  },
);
