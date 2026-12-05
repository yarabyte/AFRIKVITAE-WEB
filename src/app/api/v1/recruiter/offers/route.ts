import {
  createOfferBodySchema,
  offerDetailSchema,
  recruiterOffersListResponseSchema,
  recruiterOffersQuerySchema,
} from "@/schemas/offer";
import { UnauthenticatedError } from "@/server/http/errors";
import { defineRoute } from "@/server/http/handler";
import { createOffer, listRecruiterOffers } from "@/server/services/offer.service";

export const GET = defineRoute(
  {
    method: "get",
    path: "/recruiter/offers",
    auth: true,
    roles: ["RECRUITER"],
    query: recruiterOffersQuerySchema,
    response: recruiterOffersListResponseSchema,
    rateLimit: "default",
    openapi: {
      operationId: "listRecruiterOffers",
      tag: "recruiter",
      summary: "Liste des offres de l'organisation",
    },
  },
  async ({ viewer, query }) => {
    if (!viewer) throw new UnauthenticatedError();
    return listRecruiterOffers(viewer, query);
  },
);

export const POST = defineRoute(
  {
    method: "post",
    path: "/recruiter/offers",
    auth: true,
    roles: ["RECRUITER"],
    body: createOfferBodySchema,
    response: offerDetailSchema,
    rateLimit: "default",
    successStatus: 201,
    openapi: {
      operationId: "createRecruiterOffer",
      tag: "recruiter",
      summary: "Créer une offre (brouillon)",
    },
  },
  async ({ viewer, body }) => {
    if (!viewer) throw new UnauthenticatedError();
    return createOffer(viewer, body);
  },
);
