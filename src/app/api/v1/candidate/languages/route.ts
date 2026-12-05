import { candidateProfileResponseSchema, replaceLanguagesBodySchema } from "@/schemas/candidate";
import { UnauthenticatedError } from "@/server/http/errors";
import { defineRoute } from "@/server/http/handler";
import { replaceLanguages } from "@/server/services/candidate-profile.service";

export const PUT = defineRoute(
  {
    method: "put",
    path: "/candidate/languages",
    auth: true,
    roles: ["CANDIDATE"],
    body: replaceLanguagesBodySchema,
    response: candidateProfileResponseSchema,
    rateLimit: "default",
    openapi: {
      operationId: "replaceCandidateLanguages",
      tag: "candidate",
      summary: "Remplacer la liste des langues",
    },
  },
  async ({ viewer, body }) => {
    if (!viewer) throw new UnauthenticatedError();
    return replaceLanguages(viewer, body.languages);
  },
);
