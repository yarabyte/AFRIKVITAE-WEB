import { adminIdParamsSchema } from "@/schemas/admin-common";
import { adminOfferDetailSchema } from "@/schemas/admin-offers";
import { UnauthenticatedError } from "@/server/http/errors";
import { defineRoute } from "@/server/http/handler";
import { getAdminOffer } from "@/server/services/admin-offers.service";

export const GET = defineRoute(
  {
    method: "get",
    path: "/admin/offers/{id}",
    auth: true,
    roles: ["MODERATOR", "ADMIN", "SUPER_ADMIN"],
    params: adminIdParamsSchema,
    response: adminOfferDetailSchema,
    rateLimit: "default",
    openapi: {
      operationId: "getAdminOffer",
      tag: "admin",
      summary: "Fiche offre (admin)",
    },
  },
  async ({ viewer, params }) => {
    if (!viewer) throw new UnauthenticatedError();
    return getAdminOffer(viewer, params.id);
  },
);
