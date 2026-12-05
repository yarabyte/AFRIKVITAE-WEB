import { visibilityBodySchema, visibilityResponseSchema } from "@/schemas/candidate";
import { UnauthenticatedError } from "@/server/http/errors";
import { defineRoute } from "@/server/http/handler";
import { getVisibility, updateVisibility } from "@/server/services/candidate-visibility.service";

export const GET = defineRoute(
  {
    method: "get",
    path: "/candidate/visibility",
    auth: true,
    roles: ["CANDIDATE"],
    response: visibilityResponseSchema,
    rateLimit: "default",
    openapi: {
      operationId: "getCandidateVisibility",
      tag: "candidate",
      summary: "Paramètres de visibilité du profil",
    },
  },
  async ({ viewer }) => {
    if (!viewer) throw new UnauthenticatedError();
    return getVisibility(viewer);
  },
);

export const PATCH = defineRoute(
  {
    method: "patch",
    path: "/candidate/visibility",
    auth: true,
    roles: ["CANDIDATE"],
    body: visibilityBodySchema,
    response: visibilityResponseSchema,
    rateLimit: "default",
    openapi: {
      operationId: "updateCandidateVisibility",
      tag: "candidate",
      summary: "Modifier la visibilité du profil",
    },
  },
  async ({ viewer, body }) => {
    if (!viewer) throw new UnauthenticatedError();
    return updateVisibility(viewer, body);
  },
);
