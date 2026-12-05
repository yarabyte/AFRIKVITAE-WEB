import { z } from "zod";

import { contactActionResponseSchema } from "@/schemas/messaging";
import { UnauthenticatedError } from "@/server/http/errors";
import { defineRoute } from "@/server/http/handler";
import { blockContactRequest } from "@/server/services/contact-request.service";

const paramsSchema = z.object({ id: z.string().min(1) });

export const POST = defineRoute(
  {
    method: "post",
    path: "/candidate/contact-requests/{id}/block",
    auth: true,
    roles: ["CANDIDATE"],
    params: paramsSchema,
    response: contactActionResponseSchema,
    rateLimit: "default",
    openapi: {
      operationId: "blockContactRequest",
      tag: "candidate",
      summary: "Bloquer l'organisation (plus de recherche ni de contact)",
    },
  },
  async ({ viewer, params }) => {
    if (!viewer) throw new UnauthenticatedError();
    return blockContactRequest(viewer, params.id);
  },
);
