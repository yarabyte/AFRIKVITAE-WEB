import { adminOffersExportSchema, adminOffersListQuerySchema } from "@/schemas/admin-offers";
import { UnauthenticatedError } from "@/server/http/errors";
import { defineRoute } from "@/server/http/handler";
import { exportAdminOffersCsv } from "@/server/services/admin-offers.service";

export const GET = defineRoute(
  {
    method: "get",
    path: "/admin/offers/export",
    auth: true,
    roles: ["MODERATOR", "ADMIN", "SUPER_ADMIN"],
    query: adminOffersListQuerySchema,
    response: adminOffersExportSchema,
    rateLimit: "default",
    openapi: {
      operationId: "exportAdminOffers",
      tag: "admin",
      summary: "Export CSV des offres",
    },
  },
  async ({ viewer, query, request, requestId }) => {
    if (!viewer) throw new UnauthenticatedError();
    return exportAdminOffersCsv(viewer, query, { request, requestId });
  },
);
