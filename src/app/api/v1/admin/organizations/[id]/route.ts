import { adminIdParamsSchema } from "@/schemas/admin-common";
import { adminOrganizationDetailSchema } from "@/schemas/admin-organizations";
import { UnauthenticatedError } from "@/server/http/errors";
import { defineRoute } from "@/server/http/handler";
import { getAdminOrganization } from "@/server/services/admin-organizations.service";

export const GET = defineRoute(
  {
    method: "get",
    path: "/admin/organizations/{id}",
    auth: true,
    roles: ["MODERATOR", "ADMIN", "SUPER_ADMIN"],
    params: adminIdParamsSchema,
    response: adminOrganizationDetailSchema,
    rateLimit: "default",
    openapi: {
      operationId: "getAdminOrganization",
      tag: "admin",
      summary: "Fiche organisation (admin)",
    },
  },
  async ({ viewer, params }) => {
    if (!viewer) throw new UnauthenticatedError();
    return getAdminOrganization(viewer, params.id);
  },
);
