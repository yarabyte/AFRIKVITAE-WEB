import { adminStatsQuerySchema, adminStatsResponseSchema } from "@/schemas/admin-stats";
import { UnauthenticatedError } from "@/server/http/errors";
import { defineRoute } from "@/server/http/handler";
import { getAdminDashboardStats } from "@/server/services/admin-dashboard.service";

export const GET = defineRoute(
  {
    method: "get",
    path: "/admin/stats",
    auth: true,
    roles: ["MODERATOR", "ADMIN", "SUPER_ADMIN"],
    query: adminStatsQuerySchema,
    response: adminStatsResponseSchema,
    rateLimit: "default",
    openapi: {
      operationId: "getAdminStats",
      tag: "admin",
      summary: "Tableau de bord KPI (période paramétrable)",
      description:
        "Agrégats CDC §23 / §39. Les tuiles et graphiques de revenus sont omis pour le rôle MODERATOR.",
    },
  },
  async ({ viewer, query }) => {
    if (!viewer) throw new UnauthenticatedError();
    return getAdminDashboardStats(viewer, query);
  },
);
