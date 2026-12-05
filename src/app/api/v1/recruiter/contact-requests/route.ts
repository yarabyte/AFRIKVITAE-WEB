import { contactRequestResponseSchema, createContactRequestBodySchema } from "@/schemas/messaging";
import { UnauthenticatedError } from "@/server/http/errors";
import { defineRoute } from "@/server/http/handler";
import { createContactRequest } from "@/server/services/contact-request.service";

export const POST = defineRoute(
  {
    method: "post",
    path: "/recruiter/contact-requests",
    auth: true,
    roles: ["RECRUITER"],
    body: createContactRequestBodySchema,
    response: contactRequestResponseSchema,
    rateLimit: "contact",
    successStatus: 201,
    openapi: {
      operationId: "createContactRequest",
      tag: "recruiter",
      summary: "Initier une sollicitation de contact sécurisée",
    },
  },
  async ({ viewer, body }) => {
    if (!viewer) throw new UnauthenticatedError();
    return createContactRequest(viewer, body);
  },
);
