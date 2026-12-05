import { NextResponse } from "next/server";

import "@/server/openapi/routes";
import { generateOpenApiDocument } from "@/server/openapi/registry";

export async function GET() {
  const document = generateOpenApiDocument();
  return NextResponse.json(document, {
    headers: {
      "Cache-Control": "public, max-age=60",
    },
  });
}
