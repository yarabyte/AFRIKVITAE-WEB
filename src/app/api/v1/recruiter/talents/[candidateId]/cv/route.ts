import { z } from "zod";

import { talentCvResponseSchema } from "@/schemas/recruiter";
import { UnauthenticatedError } from "@/server/http/errors";
import { defineRoute } from "@/server/http/handler";
import { downloadTalentCv } from "@/server/services/talent-profile.service";

const paramsSchema = z.object({ candidateId: z.string().min(1) });

export const GET = defineRoute(
  {
    method: "get",
    path: "/recruiter/talents/{candidateId}/cv",
    auth: true,
    roles: ["RECRUITER"],
    params: paramsSchema,
    response: talentCvResponseSchema,
    rateLimit: "default",
    openapi: {
      operationId: "downloadTalentCv",
      tag: "recruiter",
      summary: "URL signée du CV (premium + consentement)",
    },
  },
  async ({ viewer, params, request, requestId }) => {
    if (!viewer) throw new UnauthenticatedError();
    return downloadTalentCv(viewer, params.candidateId, { request, requestId });
  },
);
