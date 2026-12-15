import {
  adminCandidatesExportSchema,
  adminCandidatesListQuerySchema,
} from "@/schemas/admin-candidates";
import { UnauthenticatedError } from "@/server/http/errors";
import { defineRoute } from "@/server/http/handler";
import { exportAdminCandidatesCsv } from "@/server/services/admin-candidates.service";

export const GET = defineRoute(
  {
    method: "get",
    path: "/admin/candidates/export",
    auth: true,
    roles: ["MODERATOR", "ADMIN", "SUPER_ADMIN"],
    query: adminCandidatesListQuerySchema,
    response: adminCandidatesExportSchema,
    rateLimit: "default",
    openapi: {
      operationId: "exportAdminCandidates",
      tag: "admin",
      summary: "Export CSV des candidats",
    },
  },
  async ({ viewer, query, request, requestId }) => {
    if (!viewer) throw new UnauthenticatedError();
    return exportAdminCandidatesCsv(viewer, query, { request, requestId });
  },
);
