import { conversationsListSchema, conversationsQuerySchema } from "@/schemas/messaging";
import { UnauthenticatedError } from "@/server/http/errors";
import { defineRoute } from "@/server/http/handler";
import { listConversations } from "@/server/services/conversation.service";

export const GET = defineRoute(
  {
    method: "get",
    path: "/conversations",
    auth: true,
    roles: ["CANDIDATE", "RECRUITER"],
    query: conversationsQuerySchema,
    response: conversationsListSchema,
    rateLimit: "default",
    openapi: {
      operationId: "listConversations",
      tag: "messaging",
      summary: "Discussions actives",
    },
  },
  async ({ viewer, query }) => {
    if (!viewer) throw new UnauthenticatedError();
    return listConversations(viewer, query);
  },
);
