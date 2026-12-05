import { z } from "zod";

import {
  recruiterApplicationsListResponseSchema,
  recruiterApplicationsQuerySchema,
} from "@/schemas/offer";
import { UnauthenticatedError } from "@/server/http/errors";
import { defineRoute } from "@/server/http/handler";
import { listOfferApplications } from "@/server/services/application.service";

const paramsSchema = z.object({ id: z.string().min(1) });

export const GET = defineRoute(
  {
    method: "get",
    path: "/recruiter/offers/{id}/applications",
    auth: true,
    roles: ["RECRUITER"],
    params: paramsSchema,
    query: recruiterApplicationsQuerySchema,
    response: recruiterApplicationsListResponseSchema,
    rateLimit: "default",
    openapi: {
      operationId: "listOfferApplications",
      tag: "recruiter",
      summary: "Candidatures d'une offre",
    },
  },
  async ({ viewer, params, query }) => {
    if (!viewer) throw new UnauthenticatedError();
    return listOfferApplications(viewer, params.id, query);
  },
);
