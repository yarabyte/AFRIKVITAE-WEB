import { organizationResponseSchema, updateOrganizationBodySchema } from "@/schemas/recruiter";
import { UnauthenticatedError } from "@/server/http/errors";
import { defineRoute } from "@/server/http/handler";
import { getOrganization, updateOrganization } from "@/server/services/organization.service";

export const GET = defineRoute(
  {
    method: "get",
    path: "/recruiter/organization",
    auth: true,
    roles: ["RECRUITER"],
    response: organizationResponseSchema,
    rateLimit: "default",
    openapi: {
      operationId: "getRecruiterOrganization",
      tag: "recruiter",
      summary: "Organisation du recruteur",
    },
  },
  async ({ viewer }) => {
    if (!viewer) throw new UnauthenticatedError();
    return getOrganization(viewer);
  },
);

export const PATCH = defineRoute(
  {
    method: "patch",
    path: "/recruiter/organization",
    auth: true,
    roles: ["RECRUITER"],
    body: updateOrganizationBodySchema,
    response: organizationResponseSchema,
    rateLimit: "default",
    openapi: {
      operationId: "updateRecruiterOrganization",
      tag: "recruiter",
      summary: "Mettre à jour l'organisation",
    },
  },
  async ({ viewer, body }) => {
    if (!viewer) throw new UnauthenticatedError();
    return updateOrganization(viewer, body);
  },
);
