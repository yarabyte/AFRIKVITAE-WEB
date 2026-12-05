import { plansListSchema, plansQuerySchema } from "@/schemas/billing";
import { defineRoute } from "@/server/http/handler";
import { listPlans } from "@/server/services/billing-plans.service";

export const GET = defineRoute(
  {
    method: "get",
    path: "/plans",
    auth: "optional",
    query: plansQuerySchema,
    response: plansListSchema,
    rateLimit: "default",
    openapi: {
      operationId: "listPlans",
      tag: "billing",
      summary: "Plans actifs et avantages",
    },
  },
  async ({ query }) => listPlans(query.audience),
);
