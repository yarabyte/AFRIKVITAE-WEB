import { cvResponseSchema, cvUploadBodySchema, okDeletedSchema } from "@/schemas/candidate";
import { UnauthenticatedError } from "@/server/http/errors";
import { defineRoute } from "@/server/http/handler";
import { deleteCurrentCv, getCurrentCv, uploadCv } from "@/server/services/candidate-cv.service";

export const GET = defineRoute(
  {
    method: "get",
    path: "/candidate/cv",
    auth: true,
    roles: ["CANDIDATE"],
    response: cvResponseSchema,
    rateLimit: "default",
    openapi: {
      operationId: "getCandidateCv",
      tag: "candidate",
      summary: "Métadonnées du CV courant",
    },
  },
  async ({ viewer }) => {
    if (!viewer) throw new UnauthenticatedError();
    return getCurrentCv(viewer);
  },
);

export const POST = defineRoute(
  {
    method: "post",
    path: "/candidate/cv",
    auth: true,
    roles: ["CANDIDATE"],
    body: cvUploadBodySchema,
    response: cvResponseSchema,
    rateLimit: "default",
    openapi: {
      operationId: "uploadCandidateCv",
      tag: "candidate",
      summary: "Confirmer le téléversement d'un CV (max 3 versions)",
    },
  },
  async ({ viewer, body }) => {
    if (!viewer) throw new UnauthenticatedError();
    return uploadCv(viewer, body);
  },
);

export const DELETE = defineRoute(
  {
    method: "delete",
    path: "/candidate/cv",
    auth: true,
    roles: ["CANDIDATE"],
    response: okDeletedSchema,
    rateLimit: "default",
    openapi: {
      operationId: "deleteCandidateCv",
      tag: "candidate",
      summary: "Supprimer le CV courant",
    },
  },
  async ({ viewer }) => {
    if (!viewer) throw new UnauthenticatedError();
    return deleteCurrentCv(viewer);
  },
);
