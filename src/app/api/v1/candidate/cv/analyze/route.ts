import { cvAnalysisResponseSchema, cvAnalyzeBodySchema } from "@/schemas/cv-analysis";
import { UnauthenticatedError } from "@/server/http/errors";
import { defineRoute } from "@/server/http/handler";
import { analyzeCurrentCv } from "@/server/services/cv-analysis.service";

export const POST = defineRoute(
  {
    method: "post",
    path: "/candidate/cv/analyze",
    auth: true,
    roles: ["CANDIDATE"],
    body: cvAnalyzeBodySchema,
    response: cvAnalysisResponseSchema,
    rateLimit: "cvAnalysis",
    openapi: {
      operationId: "analyzeCandidateCv",
      tag: "candidate",
      summary: "Lire le CV courant par IA et proposer des valeurs de profil",
      description:
        "Ne modifie pas le profil. `UNREADABLE` : le document n'est pas un CV exploitable. `UNAVAILABLE` : service d'analyse indisponible, proposer la saisie manuelle. Réponse possible jusqu'à 45 s.",
    },
  },
  async ({ viewer, request, requestId }) => {
    if (!viewer) throw new UnauthenticatedError();
    return analyzeCurrentCv(viewer, { request, requestId });
  },
);
