import { adminIdParamsSchema } from "@/schemas/admin-common";
import { adminUserDetailSchema } from "@/schemas/admin-users";
import { UnauthenticatedError } from "@/server/http/errors";
import { defineRoute } from "@/server/http/handler";
import { getAdminUser } from "@/server/services/admin-users.service";

export const GET = defineRoute(
  {
    method: "get",
    path: "/admin/users/{id}",
    auth: true,
    roles: ["MODERATOR", "ADMIN", "SUPER_ADMIN"],
    params: adminIdParamsSchema,
    response: adminUserDetailSchema,
    rateLimit: "default",
    openapi: {
      operationId: "getAdminUser",
      tag: "admin",
      summary: "Fiche utilisateur (admin)",
    },
  },
  async ({ viewer, params }) => {
    if (!viewer) throw new UnauthenticatedError();
    return getAdminUser(viewer, params.id);
  },
);
