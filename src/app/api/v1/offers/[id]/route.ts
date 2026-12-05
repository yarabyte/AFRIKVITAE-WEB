import { z } from "zod";

import { publicOfferDetailSchema } from "@/schemas/offer";
import { defineRoute } from "@/server/http/handler";
import { getOfferForViewer } from "@/server/services/candidate-offers.service";

const paramsSchema = z.object({ id: z.string().min(1) });

export const GET = defineRoute(
  {
    method: "get",
    path: "/offers/{id}",
    auth: "optional",
    params: paramsSchema,
    response: publicOfferDetailSchema,
    rateLimit: "default",
    openapi: {
      operationId: "getOffer",
      tag: "offers",
      summary: "Détail d'une offre (contrôles de diffusion)",
    },
  },
  async ({ viewer, params }) => {
    return getOfferForViewer(viewer, params.id);
  },
);
