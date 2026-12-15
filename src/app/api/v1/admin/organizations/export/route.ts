import {
  adminOrganizationsExportSchema,
  adminOrganizationsListQuerySchema,
} from "@/schemas/admin-organizations";
import { UnauthenticatedError } from "@/server/http/errors";
import { defineRoute } from "@/server/http/handler";
import { exportAdminOrganizationsCsv } from "@/server/services/admin-organizations.service";

export const GET = defineRoute(
  {
    method: "get",
    path: "/admin/organizations/export",
    auth: true,
    roles: ["MODERATOR", "ADMIN", "SUPER_ADMIN"],
    query: adminOrganizationsListQuerySchema,
    response: adminOrganizationsExportSchema,
    rateLimit: "default",
    openapi: {
      operationId: "exportAdminOrganizations",
      tag: "admin",
      summary: "Export CSV des organisations",
    },
  },
  async ({ viewer, query, request, requestId }) => {
    if (!viewer) throw new UnauthenticatedError();
    return exportAdminOrganizationsCsv(viewer, query, { request, requestId });
  },
);
