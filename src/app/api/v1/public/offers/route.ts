import { z } from "zod";

import { publicOffersListResponseSchema } from "@/schemas/offer";
import { defineRoute } from "@/server/http/handler";
import { listPublicOffers } from "@/server/services/candidate-offers.service";

const querySchema = z.object({
  domainId: z.string().optional(),
  cursor: z.string().optional(),
  limit: z.coerce.number().int().min(1).max(50).optional().default(20),
});

export const GET = defineRoute(
  {
    method: "get",
    path: "/public/offers",
    auth: false,
    query: querySchema,
    response: publicOffersListResponseSchema,
    rateLimit: "default",
    openapi: {
      operationId: "listPublicOffers",
      tag: "offers",
      summary: "Offres publiques (landing / SEO)",
    },
  },
  async ({ query }) => {
    return listPublicOffers(query);
  },
);
