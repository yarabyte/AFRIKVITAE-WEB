import { candidateProfileResponseSchema, replaceSkillsBodySchema } from "@/schemas/candidate";
import { UnauthenticatedError } from "@/server/http/errors";
import { defineRoute } from "@/server/http/handler";
import { replaceSkills } from "@/server/services/candidate-profile.service";

export const PUT = defineRoute(
  {
    method: "put",
    path: "/candidate/skills",
    auth: true,
    roles: ["CANDIDATE"],
    body: replaceSkillsBodySchema,
    response: candidateProfileResponseSchema,
    rateLimit: "default",
    openapi: {
      operationId: "replaceCandidateSkills",
      tag: "candidate",
      summary: "Remplacer la liste des compétences",
    },
  },
  async ({ viewer, body }) => {
    if (!viewer) throw new UnauthenticatedError();
    return replaceSkills(viewer, body.skills);
  },
);
