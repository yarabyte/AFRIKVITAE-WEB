import { NextResponse } from "next/server";

import { prisma } from "@/server/db";
import { createRequestId, createRequestLogger } from "@/server/logger";
import { checkStorageHealth } from "@/server/storage";

type HealthStatus = "ok" | "error";

export async function GET() {
  const requestId = createRequestId();
  const log = createRequestLogger(requestId);

  let db: HealthStatus = "error";
  let storage: HealthStatus = "error";

  try {
    await prisma.$queryRaw`SELECT 1`;
    db = "ok";
  } catch (error) {
    log.error({ err: error }, "Health check DB failed");
  }

  try {
    await checkStorageHealth();
    storage = "ok";
  } catch (error) {
    log.error({ err: error }, "Health check storage failed");
  }

  const status: HealthStatus = db === "ok" && storage === "ok" ? "ok" : "error";
  const body = { status, db, storage, requestId };

  log.info(body, "Health check");

  return NextResponse.json(body, {
    status: status === "ok" ? 200 : 503,
    headers: { "x-request-id": requestId },
  });
}
