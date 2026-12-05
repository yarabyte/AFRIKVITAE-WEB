import { z } from "zod";

import { openApplicationConversationResponseSchema } from "@/schemas/messaging";
import { UnauthenticatedError } from "@/server/http/errors";
import { defineRoute } from "@/server/http/handler";
import { openConversationFromApplication } from "@/server/services/conversation.service";

const paramsSchema = z.object({ id: z.string().min(1) });

export const POST = defineRoute(
  {
    method: "post",
    path: "/recruiter/applications/{id}/conversation",
    auth: true,
    roles: ["RECRUITER"],
    params: paramsSchema,
    response: openApplicationConversationResponseSchema,
    rateLimit: "contact",
    successStatus: 201,
    openapi: {
      operationId: "openApplicationConversation",
      tag: "recruiter",
      summary: "Ouvrir une conversation depuis une candidature",
    },
  },
  async ({ viewer, params }) => {
    if (!viewer) throw new UnauthenticatedError();
    return openConversationFromApplication(viewer, params.id);
  },
);
