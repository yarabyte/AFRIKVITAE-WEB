import { entitlementsResponseSchema } from "@/schemas/recruiter";
import { UnauthenticatedError } from "@/server/http/errors";
import { defineRoute } from "@/server/http/handler";
import { getEntitlements } from "@/server/policies/entitlements";

export const GET = defineRoute(
  {
    method: "get",
    path: "/recruiter/entitlements",
    auth: true,
    roles: ["RECRUITER"],
    response: entitlementsResponseSchema,
    rateLimit: "default",
    openapi: {
      operationId: "getRecruiterEntitlements",
      tag: "recruiter",
      summary: "Plan, quotas restants et fonctionnalités de l'organisation",
    },
  },
  async ({ viewer }) => {
    if (!viewer) throw new UnauthenticatedError();
    return getEntitlements(viewer);
  },
);
