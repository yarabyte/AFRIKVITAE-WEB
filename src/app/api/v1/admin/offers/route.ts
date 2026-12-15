import { adminOffersListQuerySchema, adminOffersListResponseSchema } from "@/schemas/admin-offers";
import { UnauthenticatedError } from "@/server/http/errors";
import { defineRoute } from "@/server/http/handler";
import { listAdminOffers } from "@/server/services/admin-offers.service";

export const GET = defineRoute(
  {
    method: "get",
    path: "/admin/offers",
    auth: true,
    roles: ["MODERATOR", "ADMIN", "SUPER_ADMIN"],
    query: adminOffersListQuerySchema,
    response: adminOffersListResponseSchema,
    rateLimit: "default",
    openapi: {
      operationId: "listAdminOffers",
      tag: "admin",
      summary: "Liste des offres (admin)",
    },
  },
  async ({ viewer, query }) => {
    if (!viewer) throw new UnauthenticatedError();
    return listAdminOffers(viewer, query);
  },
);
