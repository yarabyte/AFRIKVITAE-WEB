import {
  savedSearchBodySchema,
  savedSearchSchema,
  savedSearchesListResponseSchema,
} from "@/schemas/recruiter";
import { UnauthenticatedError } from "@/server/http/errors";
import { defineRoute } from "@/server/http/handler";
import { createSavedSearch, listSavedSearches } from "@/server/services/saved-searches.service";

export const GET = defineRoute(
  {
    method: "get",
    path: "/recruiter/saved-searches",
    auth: true,
    roles: ["RECRUITER"],
    response: savedSearchesListResponseSchema,
    rateLimit: "default",
    openapi: {
      operationId: "listSavedSearches",
      tag: "recruiter",
      summary: "Alertes de recherche enregistrées",
    },
  },
  async ({ viewer }) => {
    if (!viewer) throw new UnauthenticatedError();
    return listSavedSearches(viewer);
  },
);

export const POST = defineRoute(
  {
    method: "post",
    path: "/recruiter/saved-searches",
    auth: true,
    roles: ["RECRUITER"],
    body: savedSearchBodySchema,
    response: savedSearchSchema,
    rateLimit: "default",
    successStatus: 201,
    openapi: {
      operationId: "createSavedSearch",
      tag: "recruiter",
      summary: "Créer une alerte de recherche (Pro)",
    },
  },
  async ({ viewer, body }) => {
    if (!viewer) throw new UnauthenticatedError();
    return createSavedSearch(viewer, body);
  },
);
