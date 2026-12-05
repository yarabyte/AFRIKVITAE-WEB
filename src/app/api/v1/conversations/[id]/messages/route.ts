import { z } from "zod";

import {
  messagesListSchema,
  messagesQuerySchema,
  sendMessageBodySchema,
  sendMessageResponseSchema,
} from "@/schemas/messaging";
import { UnauthenticatedError } from "@/server/http/errors";
import { defineRoute } from "@/server/http/handler";
import { listMessages, sendMessage } from "@/server/services/conversation.service";

const paramsSchema = z.object({ id: z.string().min(1) });

export const GET = defineRoute(
  {
    method: "get",
    path: "/conversations/{id}/messages",
    auth: true,
    roles: ["CANDIDATE", "RECRUITER"],
    params: paramsSchema,
    query: messagesQuerySchema,
    response: messagesListSchema,
    rateLimit: "default",
    openapi: {
      operationId: "listConversationMessages",
      tag: "messaging",
      summary: "Messages d'une conversation",
    },
  },
  async ({ viewer, params, query }) => {
    if (!viewer) throw new UnauthenticatedError();
    return listMessages(viewer, params.id, query);
  },
);

export const POST = defineRoute(
  {
    method: "post",
    path: "/conversations/{id}/messages",
    auth: true,
    roles: ["CANDIDATE", "RECRUITER"],
    params: paramsSchema,
    body: sendMessageBodySchema,
    response: sendMessageResponseSchema,
    rateLimit: "contact",
    successStatus: 201,
    openapi: {
      operationId: "sendConversationMessage",
      tag: "messaging",
      summary: "Envoyer un message",
    },
  },
  async ({ viewer, params, body }) => {
    if (!viewer) throw new UnauthenticatedError();
    return sendMessage(viewer, params.id, body.body);
  },
);
