import { z } from "zod";

import {
  favoriteBodySchema,
  favoritesListQuerySchema,
  favoritesListResponseSchema,
} from "@/schemas/recruiter";
import { UnauthenticatedError } from "@/server/http/errors";
import { defineRoute } from "@/server/http/handler";
import { addFavorite, listFavorites } from "@/server/services/favorites.service";

export const GET = defineRoute(
  {
    method: "get",
    path: "/recruiter/favorites",
    auth: true,
    roles: ["RECRUITER"],
    query: favoritesListQuerySchema,
    response: favoritesListResponseSchema,
    rateLimit: "default",
    openapi: {
      operationId: "listFavorites",
      tag: "recruiter",
      summary: "Liste des favoris / shortlist",
    },
  },
  async ({ viewer, query }) => {
    if (!viewer) throw new UnauthenticatedError();
    return listFavorites(viewer, query);
  },
);

export const POST = defineRoute(
  {
    method: "post",
    path: "/recruiter/favorites",
    auth: true,
    roles: ["RECRUITER"],
    body: favoriteBodySchema,
    response: z.object({
      id: z.string(),
      candidateId: z.string(),
      listName: z.string(),
    }),
    rateLimit: "default",
    successStatus: 201,
    openapi: {
      operationId: "addFavorite",
      tag: "recruiter",
      summary: "Ajouter un talent aux favoris",
    },
  },
  async ({ viewer, body }) => {
    if (!viewer) throw new UnauthenticatedError();
    return addFavorite(viewer, body);
  },
);
