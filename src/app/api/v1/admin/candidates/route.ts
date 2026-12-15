import {
  adminCandidatesListQuerySchema,
  adminCandidatesListResponseSchema,
} from "@/schemas/admin-candidates";
import { UnauthenticatedError } from "@/server/http/errors";
import { defineRoute } from "@/server/http/handler";
import { listAdminCandidates } from "@/server/services/admin-candidates.service";

export const GET = defineRoute(
  {
    method: "get",
    path: "/admin/candidates",
    auth: true,
    roles: ["MODERATOR", "ADMIN", "SUPER_ADMIN"],
    query: adminCandidatesListQuerySchema,
    response: adminCandidatesListResponseSchema,
    rateLimit: "default",
    openapi: {
      operationId: "listAdminCandidates",
      tag: "admin",
      summary: "Liste des candidats (admin)",
    },
  },
  async ({ viewer, query }) => {
    if (!viewer) throw new UnauthenticatedError();
    return listAdminCandidates(viewer, query);
  },
);
