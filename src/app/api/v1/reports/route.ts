import { createReportBodySchema, createReportResponseSchema } from "@/schemas/messaging";
import { UnauthenticatedError } from "@/server/http/errors";
import { defineRoute } from "@/server/http/handler";
import { createReport } from "@/server/services/report.service";

export const POST = defineRoute(
  {
    method: "post",
    path: "/reports",
    auth: true,
    roles: ["CANDIDATE", "RECRUITER"],
    body: createReportBodySchema,
    response: createReportResponseSchema,
    rateLimit: "contact",
    successStatus: 201,
    openapi: {
      operationId: "createReport",
      tag: "common",
      summary: "Signaler un profil, une offre, une organisation ou un message",
    },
  },
  async ({ viewer, body }) => {
    if (!viewer) throw new UnauthenticatedError();
    return createReport(viewer, body);
  },
);
