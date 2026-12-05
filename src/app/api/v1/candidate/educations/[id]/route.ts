import {
  educationPatchSchema,
  educationSchema,
  idParamsSchema,
  okDeletedSchema,
} from "@/schemas/candidate";
import { UnauthenticatedError } from "@/server/http/errors";
import { defineRoute } from "@/server/http/handler";
import {
  deleteEducation,
  getEducation,
  updateEducation,
} from "@/server/services/candidate-profile.service";

export const GET = defineRoute(
  {
    method: "get",
    path: "/candidate/educations/{id}",
    auth: true,
    roles: ["CANDIDATE"],
    params: idParamsSchema,
    response: educationSchema,
    rateLimit: "default",
    openapi: {
      operationId: "getCandidateEducation",
      tag: "candidate",
      summary: "Détail d'une formation",
    },
  },
  async ({ viewer, params }) => {
    if (!viewer) throw new UnauthenticatedError();
    return getEducation(viewer, params.id);
  },
);

export const PATCH = defineRoute(
  {
    method: "patch",
    path: "/candidate/educations/{id}",
    auth: true,
    roles: ["CANDIDATE"],
    params: idParamsSchema,
    body: educationPatchSchema,
    response: educationSchema,
    rateLimit: "default",
    openapi: {
      operationId: "updateCandidateEducation",
      tag: "candidate",
      summary: "Modifier une formation",
    },
  },
  async ({ viewer, params, body }) => {
    if (!viewer) throw new UnauthenticatedError();
    return updateEducation(viewer, params.id, body);
  },
);

export const DELETE = defineRoute(
  {
    method: "delete",
    path: "/candidate/educations/{id}",
    auth: true,
    roles: ["CANDIDATE"],
    params: idParamsSchema,
    response: okDeletedSchema,
    rateLimit: "default",
    openapi: {
      operationId: "deleteCandidateEducation",
      tag: "candidate",
      summary: "Supprimer une formation",
    },
  },
  async ({ viewer, params }) => {
    if (!viewer) throw new UnauthenticatedError();
    return deleteEducation(viewer, params.id);
  },
);
