import { skillsQuerySchema, skillsResponseSchema } from "@/schemas/referentials";
import { defineRoute } from "@/server/http/handler";
import { searchSkills } from "@/server/services/referentials";

export const GET = defineRoute(
  {
    method: "get",
    path: "/skills",
    auth: false,
    query: skillsQuerySchema,
    response: skillsResponseSchema,
    rateLimit: "search",
    openapi: {
      operationId: "searchSkills",
      tag: "common",
      summary: "Autocomplétion de compétences",
    },
  },
  async ({ query }) => {
    const items = await searchSkills({
      query: query.query,
      domainId: query.domainId,
    });
    return { items };
  },
);
