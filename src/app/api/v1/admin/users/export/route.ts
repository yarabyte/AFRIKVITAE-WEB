import { adminUsersExportSchema, adminUsersListQuerySchema } from "@/schemas/admin-users";
import { UnauthenticatedError } from "@/server/http/errors";
import { defineRoute } from "@/server/http/handler";
import { exportAdminUsersCsv } from "@/server/services/admin-users.service";

export const GET = defineRoute(
  {
    method: "get",
    path: "/admin/users/export",
    auth: true,
    roles: ["MODERATOR", "ADMIN", "SUPER_ADMIN"],
    query: adminUsersListQuerySchema,
    response: adminUsersExportSchema,
    rateLimit: "default",
    openapi: {
      operationId: "exportAdminUsers",
      tag: "admin",
      summary: "Export CSV des utilisateurs",
    },
  },
  async ({ viewer, query, request, requestId }) => {
    if (!viewer) throw new UnauthenticatedError();
    return exportAdminUsersCsv(viewer, query, { request, requestId });
  },
);
