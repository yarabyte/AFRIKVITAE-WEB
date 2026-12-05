import { candidateHomeResponseSchema } from "@/schemas/candidate";
import { UnauthenticatedError } from "@/server/http/errors";
import { defineRoute } from "@/server/http/handler";
import { getCandidateHome } from "@/server/services/candidate-home.service";

export const GET = defineRoute(
  {
    method: "get",
    path: "/candidate/home",
    auth: true,
    roles: ["CANDIDATE"],
    response: candidateHomeResponseSchema,
    rateLimit: "default",
    openapi: {
      operationId: "getCandidateHome",
      tag: "candidate",
      summary: "Accueil candidat (identité, complétude, stats, offres)",
    },
  },
  async ({ viewer }) => {
    if (!viewer) throw new UnauthenticatedError();
    return getCandidateHome(viewer);
  },
);
