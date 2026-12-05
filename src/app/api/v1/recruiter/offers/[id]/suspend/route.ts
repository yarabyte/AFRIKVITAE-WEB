import { z } from "zod";

import { offerActionResponseSchema } from "@/schemas/offer";
import { UnauthenticatedError } from "@/server/http/errors";
import { defineRoute } from "@/server/http/handler";
import { suspendOffer } from "@/server/services/offer.service";

const paramsSchema = z.object({ id: z.string().min(1) });

export const POST = defineRoute(
  {
    method: "post",
    path: "/recruiter/offers/{id}/suspend",
    auth: true,
    roles: ["RECRUITER"],
    params: paramsSchema,
    response: offerActionResponseSchema,
    rateLimit: "default",
    openapi: {
      operationId: "suspendRecruiterOffer",
      tag: "recruiter",
      summary: "Suspendre une offre publiée",
    },
  },
  async ({ viewer, params }) => {
    if (!viewer) throw new UnauthenticatedError();
    return suspendOffer(viewer, params.id);
  },
);
