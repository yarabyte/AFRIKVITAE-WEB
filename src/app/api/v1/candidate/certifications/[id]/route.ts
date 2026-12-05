import {
  certificationPatchSchema,
  certificationSchema,
  idParamsSchema,
  okDeletedSchema,
} from "@/schemas/candidate";
import { UnauthenticatedError } from "@/server/http/errors";
import { defineRoute } from "@/server/http/handler";
import {
  deleteCertification,
  getCertification,
  updateCertification,
} from "@/server/services/candidate-profile.service";

export const GET = defineRoute(
  {
    method: "get",
    path: "/candidate/certifications/{id}",
    auth: true,
    roles: ["CANDIDATE"],
    params: idParamsSchema,
    response: certificationSchema,
    rateLimit: "default",
    openapi: {
      operationId: "getCandidateCertification",
      tag: "candidate",
      summary: "Détail d'une certification",
    },
  },
  async ({ viewer, params }) => {
    if (!viewer) throw new UnauthenticatedError();
    return getCertification(viewer, params.id);
  },
);

export const PATCH = defineRoute(
  {
    method: "patch",
    path: "/candidate/certifications/{id}",
    auth: true,
    roles: ["CANDIDATE"],
    params: idParamsSchema,
    body: certificationPatchSchema,
    response: certificationSchema,
    rateLimit: "default",
    openapi: {
      operationId: "updateCandidateCertification",
      tag: "candidate",
      summary: "Modifier une certification",
    },
  },
  async ({ viewer, params, body }) => {
    if (!viewer) throw new UnauthenticatedError();
    return updateCertification(viewer, params.id, body);
  },
);

export const DELETE = defineRoute(
  {
    method: "delete",
    path: "/candidate/certifications/{id}",
    auth: true,
    roles: ["CANDIDATE"],
    params: idParamsSchema,
    response: okDeletedSchema,
    rateLimit: "default",
    openapi: {
      operationId: "deleteCandidateCertification",
      tag: "candidate",
      summary: "Supprimer une certification",
    },
  },
  async ({ viewer, params }) => {
    if (!viewer) throw new UnauthenticatedError();
    return deleteCertification(viewer, params.id);
  },
);
