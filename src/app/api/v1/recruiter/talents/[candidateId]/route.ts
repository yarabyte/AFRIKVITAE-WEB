import { z } from "zod";

import { talentProfileResponseSchema } from "@/schemas/recruiter";
import { UnauthenticatedError } from "@/server/http/errors";
import { defineRoute } from "@/server/http/handler";
import { getTalentProfile } from "@/server/services/talent-profile.service";

const paramsSchema = z.object({ candidateId: z.string().min(1) });

export const GET = defineRoute(
  {
    method: "get",
    path: "/recruiter/talents/{candidateId}",
    auth: true,
    roles: ["RECRUITER"],
    params: paramsSchema,
    response: talentProfileResponseSchema,
    rateLimit: "default",
    openapi: {
      operationId: "getTalentProfile",
      tag: "recruiter",
      summary: "Fiche talent (LIMITED ou FULL), consomme le quota de vues",
    },
  },
  async ({ viewer, params, request, requestId }) => {
    if (!viewer) throw new UnauthenticatedError();
    return getTalentProfile(viewer, params.candidateId, { request, requestId });
  },
);
