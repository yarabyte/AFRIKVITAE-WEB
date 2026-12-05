import { z } from "zod";

import { contactActionResponseSchema } from "@/schemas/messaging";
import { UnauthenticatedError } from "@/server/http/errors";
import { defineRoute } from "@/server/http/handler";
import { ignoreContactRequest } from "@/server/services/contact-request.service";

const paramsSchema = z.object({ id: z.string().min(1) });

export const POST = defineRoute(
  {
    method: "post",
    path: "/candidate/contact-requests/{id}/ignore",
    auth: true,
    roles: ["CANDIDATE"],
    params: paramsSchema,
    response: contactActionResponseSchema,
    rateLimit: "default",
    openapi: {
      operationId: "ignoreContactRequest",
      tag: "candidate",
      summary: "Ignorer une sollicitation",
    },
  },
  async ({ viewer, params }) => {
    if (!viewer) throw new UnauthenticatedError();
    return ignoreContactRequest(viewer, params.id);
  },
);
