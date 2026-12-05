import {
  candidateContactRequestsListSchema,
  candidateContactRequestsQuerySchema,
} from "@/schemas/messaging";
import { UnauthenticatedError } from "@/server/http/errors";
import { defineRoute } from "@/server/http/handler";
import { listCandidateContactRequests } from "@/server/services/contact-request.service";

export const GET = defineRoute(
  {
    method: "get",
    path: "/candidate/contact-requests",
    auth: true,
    roles: ["CANDIDATE"],
    query: candidateContactRequestsQuerySchema,
    response: candidateContactRequestsListSchema,
    rateLimit: "default",
    openapi: {
      operationId: "listCandidateContactRequests",
      tag: "candidate",
      summary: "Liste des sollicitations reçues",
    },
  },
  async ({ viewer, query }) => {
    if (!viewer) throw new UnauthenticatedError();
    return listCandidateContactRequests(viewer, query);
  },
);
