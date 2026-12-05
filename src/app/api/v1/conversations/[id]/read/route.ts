import { z } from "zod";

import { markReadResponseSchema } from "@/schemas/messaging";
import { UnauthenticatedError } from "@/server/http/errors";
import { defineRoute } from "@/server/http/handler";
import { markConversationRead } from "@/server/services/conversation.service";

const paramsSchema = z.object({ id: z.string().min(1) });

export const POST = defineRoute(
  {
    method: "post",
    path: "/conversations/{id}/read",
    auth: true,
    roles: ["CANDIDATE", "RECRUITER"],
    params: paramsSchema,
    response: markReadResponseSchema,
    rateLimit: "default",
    openapi: {
      operationId: "markConversationRead",
      tag: "messaging",
      summary: "Marquer la conversation comme lue",
    },
  },
  async ({ viewer, params }) => {
    if (!viewer) throw new UnauthenticatedError();
    return markConversationRead(viewer, params.id);
  },
);
