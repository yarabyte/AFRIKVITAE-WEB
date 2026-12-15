import { adminIdParamsSchema } from "@/schemas/admin-common";
import { adminCandidateCvResponseSchema } from "@/schemas/admin-candidates";
import { UnauthenticatedError } from "@/server/http/errors";
import { defineRoute } from "@/server/http/handler";
import { getAdminCandidateCvUrl } from "@/server/services/admin-candidates.service";

export const GET = defineRoute(
  {
    method: "get",
    path: "/admin/candidates/{id}/cv",
    auth: true,
    roles: ["MODERATOR", "ADMIN", "SUPER_ADMIN"],
    params: adminIdParamsSchema,
    response: adminCandidateCvResponseSchema,
    rateLimit: "default",
    openapi: {
      operationId: "getAdminCandidateCv",
      tag: "admin",
      summary: "URL signée du CV candidat (admin)",
    },
  },
  async ({ viewer, params, request, requestId }) => {
    if (!viewer) throw new UnauthenticatedError();
    return getAdminCandidateCvUrl(viewer, params.id, { request, requestId });
  },
);
