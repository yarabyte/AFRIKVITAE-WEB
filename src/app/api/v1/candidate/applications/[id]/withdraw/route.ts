import { z } from "zod";

import { UnauthenticatedError } from "@/server/http/errors";
import { defineRoute } from "@/server/http/handler";
import { withdrawApplication } from "@/server/services/application.service";

const paramsSchema = z.object({ id: z.string().min(1) });

export const POST = defineRoute(
  {
    method: "post",
    path: "/candidate/applications/{id}/withdraw",
    auth: true,
    roles: ["CANDIDATE"],
    params: paramsSchema,
    response: z.object({
      id: z.string(),
      status: z.literal("WITHDRAWN"),
    }),
    rateLimit: "default",
    openapi: {
      operationId: "withdrawCandidateApplication",
      tag: "candidate",
      summary: "Retirer une candidature",
    },
  },
  async ({ viewer, params }) => {
    if (!viewer) throw new UnauthenticatedError();
    return withdrawApplication(viewer, params.id);
  },
);
