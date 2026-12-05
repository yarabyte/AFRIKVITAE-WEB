import { presignBodySchema, presignResponseSchema } from "@/schemas/uploads";
import { UnauthenticatedError } from "@/server/http/errors";
import { defineRoute } from "@/server/http/handler";
import { createUploadUrl } from "@/server/storage";

export const POST = defineRoute(
  {
    method: "post",
    path: "/uploads/presign",
    auth: true,
    body: presignBodySchema,
    response: presignResponseSchema,
    rateLimit: "default",
    openapi: {
      operationId: "presignUpload",
      tag: "common",
      summary: "Obtenir une URL de téléversement pré-signée",
    },
  },
  async ({ viewer, body }) => {
    if (!viewer) throw new UnauthenticatedError();
    return createUploadUrl({
      kind: body.kind,
      userId: viewer.user.id,
      mimeType: body.mimeType,
      sizeBytes: body.sizeBytes,
    });
  },
);
