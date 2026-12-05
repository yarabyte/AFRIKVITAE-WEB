import { referentialsResponseSchema } from "@/schemas/referentials";
import { defineRoute } from "@/server/http/handler";
import { etagForPayload, getReferentials } from "@/server/services/referentials";

export const GET = defineRoute(
  {
    method: "get",
    path: "/referentials",
    auth: false,
    response: referentialsResponseSchema,
    rateLimit: "default",
    openapi: {
      operationId: "getReferentials",
      tag: "common",
      summary: "Domaines, pays, langues et enums libellés",
    },
    responseHeaders: (payload, request) => {
      const etag = etagForPayload(payload);
      const headers: Record<string, string> = {
        ETag: etag,
        "Cache-Control": "public, max-age=86400",
      };
      if (request.headers.get("if-none-match") === etag) {
        headers["X-Not-Modified"] = "1";
      }
      return headers;
    },
  },
  async () => getReferentials(),
);
