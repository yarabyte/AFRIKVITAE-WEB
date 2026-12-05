import { subscriptionResponseSchema } from "@/schemas/billing";
import { UnauthenticatedError } from "@/server/http/errors";
import { defineRoute } from "@/server/http/handler";
import { getCurrentSubscription } from "@/server/services/billing-subscription.service";

export const GET = defineRoute(
  {
    method: "get",
    path: "/billing/subscription",
    auth: true,
    roles: ["CANDIDATE", "RECRUITER"],
    response: subscriptionResponseSchema,
    rateLimit: "default",
    openapi: {
      operationId: "getBillingSubscription",
      tag: "billing",
      summary: "Abonnement courant",
    },
  },
  async ({ viewer }) => {
    if (!viewer) throw new UnauthenticatedError();
    return getCurrentSubscription(viewer);
  },
);
