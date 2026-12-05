import { experienceBodySchema, experienceSchema, listExperiencesSchema } from "@/schemas/candidate";
import { UnauthenticatedError } from "@/server/http/errors";
import { defineRoute } from "@/server/http/handler";
import { createExperience, listExperiences } from "@/server/services/candidate-profile.service";

export const GET = defineRoute(
  {
    method: "get",
    path: "/candidate/experiences",
    auth: true,
    roles: ["CANDIDATE"],
    response: listExperiencesSchema,
    rateLimit: "default",
    openapi: {
      operationId: "listCandidateExperiences",
      tag: "candidate",
      summary: "Lister les expériences",
    },
  },
  async ({ viewer }) => {
    if (!viewer) throw new UnauthenticatedError();
    return listExperiences(viewer);
  },
);

export const POST = defineRoute(
  {
    method: "post",
    path: "/candidate/experiences",
    auth: true,
    roles: ["CANDIDATE"],
    body: experienceBodySchema,
    response: experienceSchema,
    successStatus: 201,
    rateLimit: "default",
    openapi: {
      operationId: "createCandidateExperience",
      tag: "candidate",
      summary: "Ajouter une expérience",
    },
  },
  async ({ viewer, body }) => {
    if (!viewer) throw new UnauthenticatedError();
    return createExperience(viewer, body);
  },
);
