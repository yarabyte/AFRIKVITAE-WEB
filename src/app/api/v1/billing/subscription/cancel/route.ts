import { cancelSubscriptionResponseSchema } from "@/schemas/billing";
import { UnauthenticatedError } from "@/server/http/errors";
import { defineRoute } from "@/server/http/handler";
import { cancelSubscription } from "@/server/services/billing-subscription.service";

export const POST = defineRoute(
  {
    method: "post",
    path: "/billing/subscription/cancel",
    auth: true,
    roles: ["CANDIDATE", "RECRUITER"],
    response: cancelSubscriptionResponseSchema,
    rateLimit: "default",
    openapi: {
      operationId: "cancelBillingSubscription",
      tag: "billing",
      summary: "Résilier à l'échéance (cancelAtPeriodEnd)",
    },
  },
  async ({ viewer, request }) => {
    if (!viewer) throw new UnauthenticatedError();
    return cancelSubscription(viewer, request);
  },
);
