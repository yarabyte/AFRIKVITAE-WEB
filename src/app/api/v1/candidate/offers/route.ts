import { candidateOffersListResponseSchema, candidateOffersQuerySchema } from "@/schemas/offer";
import { UnauthenticatedError } from "@/server/http/errors";
import { defineRoute } from "@/server/http/handler";
import { listCandidateTargetedOffers } from "@/server/services/candidate-offers.service";

export const GET = defineRoute(
  {
    method: "get",
    path: "/candidate/offers",
    auth: true,
    roles: ["CANDIDATE"],
    query: candidateOffersQuerySchema,
    response: candidateOffersListResponseSchema,
    rateLimit: "default",
    openapi: {
      operationId: "listCandidateOffers",
      tag: "candidate",
      summary: "Offres ciblées compatibles",
    },
  },
  async ({ viewer, query }) => {
    if (!viewer) throw new UnauthenticatedError();
    return listCandidateTargetedOffers(viewer, query);
  },
);
