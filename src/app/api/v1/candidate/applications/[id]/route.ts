import { z } from "zod";

import { candidateApplicationDetailSchema } from "@/schemas/offer";
import { UnauthenticatedError } from "@/server/http/errors";
import { defineRoute } from "@/server/http/handler";
import { getCandidateApplication } from "@/server/services/application.service";

const paramsSchema = z.object({ id: z.string().min(1) });

export const GET = defineRoute(
  {
    method: "get",
    path: "/candidate/applications/{id}",
    auth: true,
    roles: ["CANDIDATE"],
    params: paramsSchema,
    response: candidateApplicationDetailSchema,
    rateLimit: "default",
    openapi: {
      operationId: "getCandidateApplication",
      tag: "candidate",
      summary: "Détail d'une candidature",
    },
  },
  async ({ viewer, params }) => {
    if (!viewer) throw new UnauthenticatedError();
    return getCandidateApplication(viewer, params.id);
  },
);
