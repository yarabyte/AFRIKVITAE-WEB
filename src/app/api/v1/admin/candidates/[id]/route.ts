import { adminIdParamsSchema } from "@/schemas/admin-common";
import { adminCandidateDetailSchema } from "@/schemas/admin-candidates";
import { UnauthenticatedError } from "@/server/http/errors";
import { defineRoute } from "@/server/http/handler";
import { getAdminCandidate } from "@/server/services/admin-candidates.service";

export const GET = defineRoute(
  {
    method: "get",
    path: "/admin/candidates/{id}",
    auth: true,
    roles: ["MODERATOR", "ADMIN", "SUPER_ADMIN"],
    params: adminIdParamsSchema,
    response: adminCandidateDetailSchema,
    rateLimit: "default",
    openapi: {
      operationId: "getAdminCandidate",
      tag: "admin",
      summary: "Fiche candidat (admin)",
    },
  },
  async ({ viewer, params }) => {
    if (!viewer) throw new UnauthenticatedError();
    return getAdminCandidate(viewer, params.id);
  },
);
