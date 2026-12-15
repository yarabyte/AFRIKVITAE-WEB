import { connection } from "next/server";
import { NextResponse } from "next/server";

/**
 * Liveness Coolify / Docker : le process Node répond.
 * Ne vérifie ni Postgres ni S3 (voir GET /api/health pour le readiness).
 */
export async function GET() {
  await connection();
  return NextResponse.json({ status: "ok" }, { status: 200 });
}
