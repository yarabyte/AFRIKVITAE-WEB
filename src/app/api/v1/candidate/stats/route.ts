import { candidateStatsResponseSchema } from "@/schemas/candidate";
import { UnauthenticatedError } from "@/server/http/errors";
import { defineRoute } from "@/server/http/handler";
import { getCandidateVisibilityStats } from "@/server/services/candidate-stats.service";

export const GET = defineRoute(
  {
    method: "get",
    path: "/candidate/stats",
    auth: true,
    roles: ["CANDIDATE"],
    response: candidateStatsResponseSchema,
    rateLimit: "default",
    openapi: {
      operationId: "getCandidateStats",
      tag: "candidate",
      summary: "Statistiques de visibilité sur 30 jours",
    },
  },
  async ({ viewer }) => {
    if (!viewer) throw new UnauthenticatedError();
    return getCandidateVisibilityStats(viewer);
  },
);
