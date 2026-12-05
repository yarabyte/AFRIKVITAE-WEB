import { z } from "zod";

import { okDeletedSchema } from "@/schemas/common";
import { UnauthenticatedError } from "@/server/http/errors";
import { defineRoute } from "@/server/http/handler";
import { removeTeamMember } from "@/server/services/team.service";

const paramsSchema = z.object({ userId: z.string().min(1) });

export const DELETE = defineRoute(
  {
    method: "delete",
    path: "/recruiter/team/{userId}",
    auth: true,
    roles: ["RECRUITER"],
    params: paramsSchema,
    response: okDeletedSchema,
    rateLimit: "default",
    openapi: {
      operationId: "removeRecruiterTeamMember",
      tag: "recruiter",
      summary: "Retirer un membre de l'équipe",
    },
  },
  async ({ viewer, params }) => {
    if (!viewer) throw new UnauthenticatedError();
    return removeTeamMember(viewer, params.userId);
  },
);
