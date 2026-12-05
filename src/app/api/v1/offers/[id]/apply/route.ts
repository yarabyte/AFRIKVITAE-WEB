import { z } from "zod";

import { applyOfferBodySchema, applyOfferResponseSchema } from "@/schemas/offer";
import { UnauthenticatedError } from "@/server/http/errors";
import { defineRoute } from "@/server/http/handler";
import { applyToOffer } from "@/server/services/application.service";

const paramsSchema = z.object({ id: z.string().min(1) });

export const POST = defineRoute(
  {
    method: "post",
    path: "/offers/{id}/apply",
    auth: true,
    roles: ["CANDIDATE"],
    params: paramsSchema,
    body: applyOfferBodySchema,
    response: applyOfferResponseSchema,
    rateLimit: "default",
    successStatus: 201,
    openapi: {
      operationId: "applyToOffer",
      tag: "offers",
      summary: "Candidater à une offre",
    },
  },
  async ({ viewer, params, body }) => {
    if (!viewer) throw new UnauthenticatedError();
    return applyToOffer(viewer, params.id, body);
  },
);
