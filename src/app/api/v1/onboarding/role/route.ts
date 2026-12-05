import { onboardingRoleBodySchema, onboardingRoleResponseSchema } from "@/schemas/onboarding";
import { UnauthenticatedError } from "@/server/http/errors";
import { defineRoute } from "@/server/http/handler";
import { completeOnboardingRole } from "@/server/services/onboarding";

export const POST = defineRoute(
  {
    method: "post",
    path: "/onboarding/role",
    auth: true,
    allowUnverified: false,
    body: onboardingRoleBodySchema,
    response: onboardingRoleResponseSchema,
    rateLimit: "default",
    openapi: {
      operationId: "completeOnboardingRole",
      tag: "common",
      summary: "Finalise le rôle et crée le profil ou l'organisation",
    },
  },
  async ({ viewer, body }) => {
    if (!viewer) throw new UnauthenticatedError();
    return completeOnboardingRole(viewer, body);
  },
);
