import { z } from "zod";

import { offerDetailSchema, updateOfferBodySchema } from "@/schemas/offer";
import { UnauthenticatedError } from "@/server/http/errors";
import { defineRoute } from "@/server/http/handler";
import { getRecruiterOffer, updateOffer } from "@/server/services/offer.service";

const paramsSchema = z.object({ id: z.string().min(1) });

export const GET = defineRoute(
  {
    method: "get",
    path: "/recruiter/offers/{id}",
    auth: true,
    roles: ["RECRUITER"],
    params: paramsSchema,
    response: offerDetailSchema,
    rateLimit: "default",
    openapi: {
      operationId: "getRecruiterOffer",
      tag: "recruiter",
      summary: "Détail d'une offre",
    },
  },
  async ({ viewer, params }) => {
    if (!viewer) throw new UnauthenticatedError();
    return getRecruiterOffer(viewer, params.id);
  },
);

export const PATCH = defineRoute(
  {
    method: "patch",
    path: "/recruiter/offers/{id}",
    auth: true,
    roles: ["RECRUITER"],
    params: paramsSchema,
    body: updateOfferBodySchema,
    response: offerDetailSchema,
    rateLimit: "default",
    openapi: {
      operationId: "updateRecruiterOffer",
      tag: "recruiter",
      summary: "Mettre à jour une offre",
    },
  },
  async ({ viewer, params, body }) => {
    if (!viewer) throw new UnauthenticatedError();
    return updateOffer(viewer, params.id, body);
  },
);
