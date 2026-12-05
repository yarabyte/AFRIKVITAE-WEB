import { candidateProfileResponseSchema, replaceMobilityBodySchema } from "@/schemas/candidate";
import { UnauthenticatedError } from "@/server/http/errors";
import { defineRoute } from "@/server/http/handler";
import { replaceMobility } from "@/server/services/candidate-profile.service";

export const PUT = defineRoute(
  {
    method: "put",
    path: "/candidate/mobility",
    auth: true,
    roles: ["CANDIDATE"],
    body: replaceMobilityBodySchema,
    response: candidateProfileResponseSchema,
    rateLimit: "default",
    openapi: {
      operationId: "replaceCandidateMobility",
      tag: "candidate",
      summary: "Remplacer pays de mobilité et domaines secondaires",
    },
  },
  async ({ viewer, body }) => {
    if (!viewer) throw new UnauthenticatedError();
    return replaceMobility(viewer, body);
  },
);
