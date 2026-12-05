import { talentSearchQuerySchema, talentSearchResponseSchema } from "@/schemas/recruiter";
import { UnauthenticatedError } from "@/server/http/errors";
import { defineRoute } from "@/server/http/handler";
import { searchRecruiterTalents } from "@/server/services/talent-search.service";

export const GET = defineRoute(
  {
    method: "get",
    path: "/recruiter/talents/search",
    auth: true,
    roles: ["RECRUITER"],
    query: talentSearchQuerySchema,
    response: talentSearchResponseSchema,
    rateLimit: "search",
    openapi: {
      operationId: "searchTalents",
      tag: "recruiter",
      summary: "Recherche multicritère de talents",
    },
  },
  async ({ viewer, query }) => {
    if (!viewer) throw new UnauthenticatedError();
    return searchRecruiterTalents(viewer, query);
  },
);
