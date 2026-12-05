import { z } from "zod";

import { viewedTalentsResponseSchema } from "@/schemas/recruiter";
import { UnauthenticatedError } from "@/server/http/errors";
import { defineRoute } from "@/server/http/handler";
import { listViewedTalents } from "@/server/services/talent-profile.service";

const querySchema = z.object({
  cursor: z.string().optional(),
  limit: z.coerce.number().int().min(1).max(50).optional().default(20),
});

export const GET = defineRoute(
  {
    method: "get",
    path: "/recruiter/talents/viewed",
    auth: true,
    roles: ["RECRUITER"],
    query: querySchema,
    response: viewedTalentsResponseSchema,
    rateLimit: "default",
    openapi: {
      operationId: "listViewedTalents",
      tag: "recruiter",
      summary: "Historique des fiches consultées",
    },
  },
  async ({ viewer, query }) => {
    if (!viewer) throw new UnauthenticatedError();
    return listViewedTalents(viewer, query);
  },
);
