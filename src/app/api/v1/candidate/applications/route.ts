import { z } from "zod";

import { candidateApplicationsListResponseSchema } from "@/schemas/offer";
import { UnauthenticatedError } from "@/server/http/errors";
import { defineRoute } from "@/server/http/handler";
import { listCandidateApplications } from "@/server/services/application.service";

const querySchema = z.object({
  cursor: z.string().optional(),
  limit: z.coerce.number().int().min(1).max(50).optional().default(20),
});

export const GET = defineRoute(
  {
    method: "get",
    path: "/candidate/applications",
    auth: true,
    roles: ["CANDIDATE"],
    query: querySchema,
    response: candidateApplicationsListResponseSchema,
    rateLimit: "default",
    openapi: {
      operationId: "listCandidateApplications",
      tag: "candidate",
      summary: "Mes candidatures",
    },
  },
  async ({ viewer, query }) => {
    if (!viewer) throw new UnauthenticatedError();
    return listCandidateApplications(viewer, query);
  },
);
