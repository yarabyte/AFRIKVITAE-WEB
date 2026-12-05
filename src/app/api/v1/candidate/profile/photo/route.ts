import { photoBodySchema, photoResponseSchema } from "@/schemas/candidate";
import { UnauthenticatedError } from "@/server/http/errors";
import { defineRoute } from "@/server/http/handler";
import { setCandidatePhoto } from "@/server/services/candidate-profile.service";

export const PUT = defineRoute(
  {
    method: "put",
    path: "/candidate/profile/photo",
    auth: true,
    roles: ["CANDIDATE"],
    body: photoBodySchema,
    response: photoResponseSchema,
    rateLimit: "default",
    openapi: {
      operationId: "setCandidatePhoto",
      tag: "candidate",
      summary: "Associer la photo téléversée au profil",
    },
  },
  async ({ viewer, body }) => {
    if (!viewer) throw new UnauthenticatedError();
    return setCandidatePhoto(viewer, body.key);
  },
);
