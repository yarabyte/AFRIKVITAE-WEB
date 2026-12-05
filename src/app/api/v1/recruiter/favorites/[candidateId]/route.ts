import { z } from "zod";

import { okDeletedSchema } from "@/schemas/common";
import { UnauthenticatedError } from "@/server/http/errors";
import { defineRoute } from "@/server/http/handler";
import { removeFavorite } from "@/server/services/favorites.service";

const paramsSchema = z.object({ candidateId: z.string().min(1) });
const querySchema = z.object({
  listName: z.string().trim().min(1).max(80).optional().default("Shortlist"),
});

export const DELETE = defineRoute(
  {
    method: "delete",
    path: "/recruiter/favorites/{candidateId}",
    auth: true,
    roles: ["RECRUITER"],
    params: paramsSchema,
    query: querySchema,
    response: okDeletedSchema,
    rateLimit: "default",
    openapi: {
      operationId: "removeFavorite",
      tag: "recruiter",
      summary: "Retirer un talent des favoris",
    },
  },
  async ({ viewer, params, query }) => {
    if (!viewer) throw new UnauthenticatedError();
    return removeFavorite(viewer, params.candidateId, query.listName);
  },
);
