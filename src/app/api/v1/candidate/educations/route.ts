import { educationBodySchema, educationSchema, listEducationsSchema } from "@/schemas/candidate";
import { UnauthenticatedError } from "@/server/http/errors";
import { defineRoute } from "@/server/http/handler";
import { createEducation, listEducations } from "@/server/services/candidate-profile.service";

export const GET = defineRoute(
  {
    method: "get",
    path: "/candidate/educations",
    auth: true,
    roles: ["CANDIDATE"],
    response: listEducationsSchema,
    rateLimit: "default",
    openapi: {
      operationId: "listCandidateEducations",
      tag: "candidate",
      summary: "Lister les formations",
    },
  },
  async ({ viewer }) => {
    if (!viewer) throw new UnauthenticatedError();
    return listEducations(viewer);
  },
);

export const POST = defineRoute(
  {
    method: "post",
    path: "/candidate/educations",
    auth: true,
    roles: ["CANDIDATE"],
    body: educationBodySchema,
    response: educationSchema,
    successStatus: 201,
    rateLimit: "default",
    openapi: {
      operationId: "createCandidateEducation",
      tag: "candidate",
      summary: "Ajouter une formation",
    },
  },
  async ({ viewer, body }) => {
    if (!viewer) throw new UnauthenticatedError();
    return createEducation(viewer, body);
  },
);
