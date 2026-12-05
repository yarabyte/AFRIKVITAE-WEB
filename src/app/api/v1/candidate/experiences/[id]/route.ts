import {
  experiencePatchSchema,
  experienceSchema,
  idParamsSchema,
  okDeletedSchema,
} from "@/schemas/candidate";
import { UnauthenticatedError } from "@/server/http/errors";
import { defineRoute } from "@/server/http/handler";
import {
  deleteExperience,
  getExperience,
  updateExperience,
} from "@/server/services/candidate-profile.service";

export const GET = defineRoute(
  {
    method: "get",
    path: "/candidate/experiences/{id}",
    auth: true,
    roles: ["CANDIDATE"],
    params: idParamsSchema,
    response: experienceSchema,
    rateLimit: "default",
    openapi: {
      operationId: "getCandidateExperience",
      tag: "candidate",
      summary: "Détail d'une expérience",
    },
  },
  async ({ viewer, params }) => {
    if (!viewer) throw new UnauthenticatedError();
    return getExperience(viewer, params.id);
  },
);

export const PATCH = defineRoute(
  {
    method: "patch",
    path: "/candidate/experiences/{id}",
    auth: true,
    roles: ["CANDIDATE"],
    params: idParamsSchema,
    body: experiencePatchSchema,
    response: experienceSchema,
    rateLimit: "default",
    openapi: {
      operationId: "updateCandidateExperience",
      tag: "candidate",
      summary: "Modifier une expérience",
    },
  },
  async ({ viewer, params, body }) => {
    if (!viewer) throw new UnauthenticatedError();
    return updateExperience(viewer, params.id, body);
  },
);

export const DELETE = defineRoute(
  {
    method: "delete",
    path: "/candidate/experiences/{id}",
    auth: true,
    roles: ["CANDIDATE"],
    params: idParamsSchema,
    response: okDeletedSchema,
    rateLimit: "default",
    openapi: {
      operationId: "deleteCandidateExperience",
      tag: "candidate",
      summary: "Supprimer une expérience",
    },
  },
  async ({ viewer, params }) => {
    if (!viewer) throw new UnauthenticatedError();
    return deleteExperience(viewer, params.id);
  },
);
