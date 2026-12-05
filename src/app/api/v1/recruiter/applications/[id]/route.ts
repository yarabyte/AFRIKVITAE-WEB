import { z } from "zod";

import { patchApplicationBodySchema, patchApplicationResponseSchema } from "@/schemas/offer";
import { UnauthenticatedError } from "@/server/http/errors";
import { defineRoute } from "@/server/http/handler";
import { patchApplication } from "@/server/services/application.service";

const paramsSchema = z.object({ id: z.string().min(1) });

export const PATCH = defineRoute(
  {
    method: "patch",
    path: "/recruiter/applications/{id}",
    auth: true,
    roles: ["RECRUITER"],
    params: paramsSchema,
    body: patchApplicationBodySchema,
    response: patchApplicationResponseSchema,
    rateLimit: "default",
    openapi: {
      operationId: "patchRecruiterApplication",
      tag: "recruiter",
      summary: "Changer le statut / note d'une candidature",
    },
  },
  async ({ viewer, params, body }) => {
    if (!viewer) throw new UnauthenticatedError();
    return patchApplication(viewer, params.id, body);
  },
);
