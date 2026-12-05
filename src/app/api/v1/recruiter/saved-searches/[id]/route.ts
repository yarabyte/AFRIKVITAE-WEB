import { z } from "zod";

import { okDeletedSchema } from "@/schemas/common";
import { UnauthenticatedError } from "@/server/http/errors";
import { defineRoute } from "@/server/http/handler";
import { deleteSavedSearch } from "@/server/services/saved-searches.service";

const paramsSchema = z.object({ id: z.string().min(1) });

export const DELETE = defineRoute(
  {
    method: "delete",
    path: "/recruiter/saved-searches/{id}",
    auth: true,
    roles: ["RECRUITER"],
    params: paramsSchema,
    response: okDeletedSchema,
    rateLimit: "default",
    openapi: {
      operationId: "deleteSavedSearch",
      tag: "recruiter",
      summary: "Supprimer une alerte de recherche",
    },
  },
  async ({ viewer, params }) => {
    if (!viewer) throw new UnauthenticatedError();
    return deleteSavedSearch(viewer, params.id);
  },
);
