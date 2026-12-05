import { cvDownloadResponseSchema } from "@/schemas/candidate";
import { UnauthenticatedError } from "@/server/http/errors";
import { defineRoute } from "@/server/http/handler";
import { downloadOwnCv } from "@/server/services/candidate-cv.service";

export const GET = defineRoute(
  {
    method: "get",
    path: "/candidate/cv/download",
    auth: true,
    roles: ["CANDIDATE"],
    response: cvDownloadResponseSchema,
    rateLimit: "default",
    openapi: {
      operationId: "downloadCandidateCv",
      tag: "candidate",
      summary: "URL signée pour télécharger son propre CV",
    },
  },
  async ({ viewer }) => {
    if (!viewer) throw new UnauthenticatedError();
    return downloadOwnCv(viewer);
  },
);
