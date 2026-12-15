import { adminUsersListQuerySchema, adminUsersListResponseSchema } from "@/schemas/admin-users";
import { UnauthenticatedError } from "@/server/http/errors";
import { defineRoute } from "@/server/http/handler";
import { listAdminUsers } from "@/server/services/admin-users.service";

export const GET = defineRoute(
  {
    method: "get",
    path: "/admin/users",
    auth: true,
    roles: ["MODERATOR", "ADMIN", "SUPER_ADMIN"],
    query: adminUsersListQuerySchema,
    response: adminUsersListResponseSchema,
    rateLimit: "default",
    openapi: {
      operationId: "listAdminUsers",
      tag: "admin",
      summary: "Liste des utilisateurs (admin)",
    },
  },
  async ({ viewer, query }) => {
    if (!viewer) throw new UnauthenticatedError();
    return listAdminUsers(viewer, query);
  },
);
