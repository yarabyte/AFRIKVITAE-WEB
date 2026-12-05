import {
  certificationBodySchema,
  certificationSchema,
  listCertificationsSchema,
} from "@/schemas/candidate";
import { UnauthenticatedError } from "@/server/http/errors";
import { defineRoute } from "@/server/http/handler";
import {
  createCertification,
  listCertifications,
} from "@/server/services/candidate-profile.service";

export const GET = defineRoute(
  {
    method: "get",
    path: "/candidate/certifications",
    auth: true,
    roles: ["CANDIDATE"],
    response: listCertificationsSchema,
    rateLimit: "default",
    openapi: {
      operationId: "listCandidateCertifications",
      tag: "candidate",
      summary: "Lister les certifications",
    },
  },
  async ({ viewer }) => {
    if (!viewer) throw new UnauthenticatedError();
    return listCertifications(viewer);
  },
);

export const POST = defineRoute(
  {
    method: "post",
    path: "/candidate/certifications",
    auth: true,
    roles: ["CANDIDATE"],
    body: certificationBodySchema,
    response: certificationSchema,
    successStatus: 201,
    rateLimit: "default",
    openapi: {
      operationId: "createCandidateCertification",
      tag: "candidate",
      summary: "Ajouter une certification",
    },
  },
  async ({ viewer, body }) => {
    if (!viewer) throw new UnauthenticatedError();
    return createCertification(viewer, body);
  },
);
