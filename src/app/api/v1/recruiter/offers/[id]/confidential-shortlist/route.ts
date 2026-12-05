import { z } from "zod";

import { confidentialShortlistResponseSchema } from "@/schemas/offer";
import { UnauthenticatedError } from "@/server/http/errors";
import { defineRoute } from "@/server/http/handler";
import { getConfidentialShortlist } from "@/server/services/confidential-shortlist.service";

const paramsSchema = z.object({ id: z.string().min(1) });

export const GET = defineRoute(
  {
    method: "get",
    path: "/recruiter/offers/{id}/confidential-shortlist",
    auth: true,
    roles: ["RECRUITER"],
    params: paramsSchema,
    response: confidentialShortlistResponseSchema,
    rateLimit: "default",
    openapi: {
      operationId: "getConfidentialShortlist",
      tag: "recruiter",
      summary: "Présélection AFRIKVITAE (offre confidentielle)",
    },
  },
  async ({ viewer, params }) => {
    if (!viewer) throw new UnauthenticatedError();
    return getConfidentialShortlist(viewer, params.id);
  },
);
