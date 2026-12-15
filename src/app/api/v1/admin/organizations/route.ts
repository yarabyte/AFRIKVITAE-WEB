import {
  adminOrganizationsListQuerySchema,
  adminOrganizationsListResponseSchema,
} from "@/schemas/admin-organizations";
import { UnauthenticatedError } from "@/server/http/errors";
import { defineRoute } from "@/server/http/handler";
import { listAdminOrganizations } from "@/server/services/admin-organizations.service";

export const GET = defineRoute(
  {
    method: "get",
    path: "/admin/organizations",
    auth: true,
    roles: ["MODERATOR", "ADMIN", "SUPER_ADMIN"],
    query: adminOrganizationsListQuerySchema,
    response: adminOrganizationsListResponseSchema,
    rateLimit: "default",
    openapi: {
      operationId: "listAdminOrganizations",
      tag: "admin",
      summary: "Liste des organisations (admin)",
    },
  },
  async ({ viewer, query }) => {
    if (!viewer) throw new UnauthenticatedError();
    return listAdminOrganizations(viewer, query);
  },
);
